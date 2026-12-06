//! CKT 6.1 fast annealing approximation: 5.2-style progressive resolution.
//! Candidate text remains until all its reading groups finish. No prefix menus.
use super::{Data, Motor, Track, balance, power_score};
use serde_json::{Value, json};
use std::hash::{BuildHasherDefault, Hasher};
use std::{collections::HashMap, time::Instant};
#[derive(Default)]
struct NumericHasher(u64);
impl Hasher for NumericHasher {
    fn finish(&self) -> u64 {
        let mut x = self.0;
        x ^= x >> 30;
        x = x.wrapping_mul(0xbf58476d1ce4e5b9);
        x ^= x >> 27;
        x = x.wrapping_mul(0x94d049bb133111eb);
        x ^ (x >> 31)
    }
    fn write(&mut self, bytes: &[u8]) {
        for &b in bytes {
            self.0 = self.0.rotate_left(7) ^ (b as u64);
        }
    }
    fn write_u64(&mut self, v: u64) {
        self.0 = self.0.rotate_left(21) ^ v.wrapping_mul(0x9e3779b97f4a7c15);
    }
}
type NumericMap<K, V> = HashMap<K, V, BuildHasherDefault<NumericHasher>>;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
struct Key([u64; 3]);
impl Key {
    fn new(code: &[u8]) -> Self {
        assert!(code.len() <= 30, "packed scorer supports up to 30 keys");
        let mut words = [0; 3];
        for (i, &c) in code.iter().enumerate() {
            let v = if c.is_ascii_uppercase() {
                c - b'A' + 26
            } else {
                c - b'a'
            } as u64;
            let bit = i * 6;
            let word = bit / 64;
            let shift = bit % 64;
            words[word] |= v << shift;
            if shift > 58 {
                words[word + 1] |= v >> (64 - shift);
            }
        }
        words[2] |= (code.len() as u64) << 56;
        Self(words)
    }
}
#[derive(Clone, Copy)]
struct Path {
    signature: usize,
    aux: u8,
    fixed: u8,
}
struct Stage {
    len: usize,
    first: usize,
    count: usize,
}
struct Row {
    target: usize,
    task: Option<usize>,
    first: usize,
    count: usize,
}
pub(super) struct Prepared {
    edge_index: Vec<usize>,
    paths: Vec<Path>,
    stages: Vec<Stage>,
    rows: Vec<Row>,
    by_length: Vec<Vec<usize>>,
    aba: Vec<bool>,
    remaining: Vec<usize>,
}
impl Prepared {
    pub fn new(d: &Data) -> Self {
        let ns = d.signature_offsets.len() - 1;
        let mut aba = vec![false; ns];
        for &s in &d.aba_prefix_ids {
            aba[s] = true;
        }
        let len = |s: usize| d.signature_offsets[s + 1] - d.signature_offsets[s];
        let max = (0..ns).map(len).max().unwrap_or(0);
        let mut by_length = vec![Vec::new(); max + 1];
        let mut remaining = vec![0; d.order.len()];
        for &t in &d.targets {
            remaining[t] += 1;
        }
        let mut shadows: HashMap<usize, Vec<usize>> = HashMap::new();
        let mut prefixes = HashMap::new();
        for s in 0..ns {
            by_length[len(s)].push(s);
            if aba[s] {
                prefixes.insert(
                    d.tokens[d.signature_offsets[s]..d.signature_offsets[s + 1]].to_vec(),
                    s,
                );
            }
            for &id in &d.competitor_ids[d.competitor_offsets[s]..d.competitor_offsets[s + 1]] {
                if remaining[id] > 0 || d.lengths[id] >= 5 && len(s) != d.lengths[id] {
                    continue;
                }
                shadows.entry(id).or_default().push(s);
            }
        }
        let mut all: Vec<(usize, Option<usize>, Vec<Path>)> =
            Vec::with_capacity(d.targets.len() + shadows.len());
        for ti in 0..d.targets.len() {
            let mut paths = Vec::new();
            let mut extra = Vec::new();
            for ri in d.task_offsets[ti]..d.task_offsets[ti + 1] {
                let s = d.route_ids[ri];
                paths.push(Path {
                    signature: s,
                    aux: d.route_aux[ri],
                    fixed: 0,
                });
                if d.task_lengths[ti] == 2 && len(s) == 4 && d.route_aux[ri] == 0 {
                    if let Some(&p) =
                        prefixes.get(&d.tokens[d.signature_offsets[s]..d.signature_offsets[s] + 3])
                    {
                        extra.push(p);
                    }
                }
            }
            extra.sort_unstable();
            extra.dedup();
            for p in extra {
                if !paths.iter().any(|v| v.signature == p) {
                    paths.push(Path {
                        signature: p,
                        aux: 0,
                        fixed: 0,
                    });
                }
            }
            if d.task_fixed[ti] != 0 {
                paths.push(Path {
                    signature: 0,
                    aux: 0,
                    fixed: d.task_fixed[ti],
                });
            }
            all.push((d.targets[ti], Some(ti), paths));
        }
        let fixed: HashMap<_, _> = d
            .fixed
            .iter()
            .map(|(c, id)| (*id, c.as_bytes()[0]))
            .collect();
        let mut shadow_ids: Vec<_> = shadows.into_iter().collect();
        shadow_ids.sort_unstable_by_key(|r| r.0);
        for (id, mut signatures) in shadow_ids {
            signatures.sort_unstable();
            signatures.dedup();
            remaining[id] = 1;
            let mut paths: Vec<_> = signatures
                .into_iter()
                .map(|signature| Path {
                    signature,
                    aux: 0,
                    fixed: 0,
                })
                .collect();
            if let Some(&c) = fixed.get(&id) {
                paths.push(Path {
                    signature: 0,
                    aux: 0,
                    fixed: c,
                });
            }
            all.push((id, None, paths));
        }
        let mut result = Self {
            edge_index: Vec::new(),
            paths: Vec::new(),
            stages: Vec::new(),
            rows: Vec::new(),
            by_length,
            aba,
            remaining,
        };
        for (target, task, mut paths) in all {
            paths.sort_by_key(|p| if p.fixed != 0 { 1 } else { len(p.signature) });
            let first = result.stages.len();
            let mut i = 0;
            while i < paths.len() {
                let n = if paths[i].fixed != 0 {
                    1
                } else {
                    len(paths[i].signature)
                };
                let begin = i;
                i += 1;
                while i < paths.len()
                    && (if paths[i].fixed != 0 {
                        1
                    } else {
                        len(paths[i].signature)
                    }) == n
                {
                    i += 1;
                }
                let start = result.paths.len();
                result.paths.extend_from_slice(&paths[begin..i]);
                for p in &paths[begin..i] {
                    result.edge_index.push(if p.fixed != 0 {
                        usize::MAX
                    } else {
                        let start = d.competitor_offsets[p.signature];
                        start
                            + d.competitor_ids[start..d.competitor_offsets[p.signature + 1]]
                                .iter()
                                .position(|&id| id == target)
                                .expect("path target missing from competitors")
                    });
                }
                result.stages.push(Stage {
                    len: n,
                    first: start,
                    count: i - begin,
                });
            }
            result.rows.push(Row {
                target,
                task,
                first,
                count: result.stages.len() - first,
            });
        }
        result
    }
    pub fn score(&self, d: &Data, motor: &Motor, request: &Value) -> Result<Value, String> {
        let began = Instant::now();
        let options = &request["options"];
        let mut lookup = Vec::new();
        for role in ["initial", "final"] {
            let v = request["layout"][role]
                .as_str()
                .ok_or("missing layout")?
                .as_bytes();
            if v.len() != 26 || !v.iter().all(u8::is_ascii_lowercase) {
                return Err("layout requires 26 lowercase keys per role".into());
            }
            lookup.extend_from_slice(v);
        }
        lookup.extend(b'a'..=b'z');
        lookup.extend(lookup.clone().iter().map(u8::to_ascii_uppercase));
        let shift_ms = options["shiftRunMs"].as_f64().unwrap_or(0.0);
        let first_key_ms = options["firstKeyMs"].as_f64().unwrap_or(120.0);
        if !first_key_ms.is_finite() || first_key_ms < 0.0 {
            return Err("invalid first-key cost".into());
        }
        if !shift_ms.is_finite() || shift_ms < 0.0 {
            return Err("invalid Shift cost".into());
        }
        if options["legacyEngineering"].as_bool() == Some(true) {
            return Err("legacyEngineering unsupported".into());
        }
        if options["standardFixed"].as_bool() == Some(true) && d.standard_fixed.is_empty() {
            return Err(
                "standardFixed requires prepare-ckt61-progressive.ts input metadata".into(),
            );
        }
        let aba_selectable = options["abaSelectable"].as_bool().unwrap_or(true);
        let balanced = options["lengthBalance"].as_bool().unwrap_or(true);
        let profiling = options["profile"].as_bool() == Some(true);
        let decode = |s: usize| {
            d.tokens[d.signature_offsets[s]..d.signature_offsets[s + 1]]
                .iter()
                .map(|&t| lookup[t as usize])
                .collect::<Vec<_>>()
        };
        let aba_code = |code: &[u8]| {
            code.len() == 3
                && !b"aeuio".contains(&code[0])
                && b"aeuio".contains(&code[1])
                && !b"aeuio".contains(&code[2])
                && code.iter().all(u8::is_ascii_lowercase)
        };
        let mut keys = vec![Key([0; 3]); self.aba.len()];
        let mut eligible = vec![true; self.aba.len()];
        for s in 0..keys.len() {
            let code = decode(s);
            if code.len() > 30 {
                return Err("template exceeds packed maximum of 30 keys".into());
            }
            keys[s] = Key::new(&code);
            if self.aba[s] {
                eligible[s] = aba_code(&code);
            }
        }
        let owners: HashMap<usize, Option<Key>> = d
            .aba_owners
            .iter()
            .map(|(id, t)| {
                (
                    *id,
                    t.as_ref().map(|t| {
                        Key::new(&t.iter().map(|&v| lookup[v as usize]).collect::<Vec<_>>())
                    }),
                )
            })
            .collect();
        // Preserve serialized ownership order on overlapping physical slots.
        // Iterating a HashMap here would make the chosen owner nondeterministic.
        let selected: HashMap<Key, usize> = d
            .aba_owners
            .iter()
            .filter_map(|(id, t)| {
                t.as_ref().map(|t| {
                    (
                        Key::new(&t.iter().map(|&v| lookup[v as usize]).collect::<Vec<_>>()),
                        *id,
                    )
                })
            })
            .collect();
        let mut fixed: HashMap<Key, usize> = d
            .fixed
            .iter()
            .map(|(c, id)| (Key::new(c.as_bytes()), *id))
            .collect();
        if options["standardFixed"].as_bool() == Some(true) {
            for (tokens, id) in &d.standard_fixed {
                let code = tokens
                    .iter()
                    .map(|&v| lookup[v as usize])
                    .collect::<Vec<_>>();
                fixed.entry(Key::new(&code)).or_insert(*id);
            }
        }
        let mut remaining = self.remaining.clone();
        let mut active: Vec<usize> = (0..self.rows.len()).collect();
        let mut next_stage = vec![0; self.rows.len()];
        let mut outcomes = vec![None; d.targets.len()];
        let mut cache: NumericMap<Key, f64> = NumericMap::default();
        let mut edge_ranks = vec![0usize; d.competitor_ids.len()];
        let mut text_rank = vec![0usize; d.order.len()];
        let mut signature_next = vec![usize::MAX; keys.len()];
        let (mut bucket_ms, mut balance_ms, mut route_ms) = (0.0, 0.0, 0.0);
        let build_seconds = began.elapsed().as_secs_f64();
        for n in 1..self.by_length.len() {
            let bucket_start = profiling.then(Instant::now);
            let mut bucket_index: NumericMap<Key, usize> = NumericMap::default();
            let mut buckets: Vec<(Key, Vec<usize>, usize)> = Vec::new();
            for &s in &self.by_length[n] {
                if !eligible[s] {
                    continue;
                }
                let mut ids = d.competitor_ids
                    [d.competitor_offsets[s]..d.competitor_offsets[s + 1]]
                    .iter()
                    .copied()
                    .filter(|&id| remaining[id] > 0);
                if let Some(first) = ids.next() {
                    let index = *bucket_index.entry(keys[s]).or_insert_with(|| {
                        buckets.push((keys[s], Vec::new(), usize::MAX));
                        buckets.len() - 1
                    });
                    let bucket = &mut buckets[index];
                    signature_next[s] = bucket.2;
                    bucket.2 = s;
                    bucket.1.push(first);
                    bucket.1.extend(ids);
                }
            }
            for (key, ids, head) in buckets.iter_mut() {
                ids.sort_unstable_by_key(|&id| d.order[id]);
                ids.dedup();
                if balanced && d.capacity == "21x26" && n >= 4 {
                    // Uppercase tails bypass balance. The key contains case.
                    let code_lower = (0..n).all(|i| key_at(*key, i) < 26);
                    if code_lower {
                        let t = profiling.then(Instant::now);
                        *ids = balance(std::mem::take(ids), &d.lengths);
                        if let Some(t) = t {
                            balance_ms += t.elapsed().as_secs_f64() * 1000.0;
                        }
                    }
                }
                if n == 3 && d.capacity == "21x26" {
                    // Only genuine ABA buckets participate in ownership.
                    let chars: Vec<_> = (0..n).map(|i| b'a' + key_at(*key, i)).collect();
                    if aba_code(&chars) {
                        let blocked = |id: usize| {
                            if let Some(&owner) = selected.get(key) {
                                owner != id
                            } else {
                                owners.get(&id).is_some_and(|k| *k != Some(*key))
                            }
                        };
                        if ids.first().is_some_and(|&id| blocked(id)) {
                            if let Some(i) = ids.iter().position(|&id| !blocked(id)) {
                                let id = ids.remove(i);
                                ids.insert(0, id);
                            }
                        }
                    }
                }
                if let Some(&owner) = fixed.get(key) {
                    if remaining[owner] > 0 {
                        ids.retain(|&id| id != owner);
                        ids.insert(0, owner);
                    }
                }
                for (i, &id) in ids.iter().enumerate() {
                    text_rank[id] = i + 1;
                }
                let mut s = *head;
                while s != usize::MAX {
                    for j in d.competitor_offsets[s]..d.competitor_offsets[s + 1] {
                        let id = d.competitor_ids[j];
                        edge_ranks[j] = if remaining[id] > 0 { text_rank[id] } else { 0 };
                    }
                    s = signature_next[s];
                }
            }
            if let Some(t) = bucket_start {
                bucket_ms += t.elapsed().as_secs_f64() * 1000.0;
            }
            let route_start = profiling.then(Instant::now);
            let mut next = Vec::with_capacity(active.len());
            let mut finished = Vec::new();
            for r in active {
                let row = &self.rows[r];
                let si = row.first + next_stage[r];
                let st = &self.stages[si];
                if st.len != n {
                    next.push(r);
                    continue;
                }
                let mut best_rank = usize::MAX;
                let mut candidates = Vec::new();
                for pi in st.first..st.first + st.count {
                    let p = self.paths[pi];
                    if p.fixed == 0
                        && (!eligible[p.signature] || self.aba[p.signature] && !aba_selectable)
                    {
                        continue;
                    }
                    let rank = if p.fixed != 0 {
                        1
                    } else {
                        edge_ranks[self.edge_index[pi]]
                    };
                    if rank == 0 {
                        continue;
                    }
                    if rank < best_rank {
                        best_rank = rank;
                        candidates.clear();
                        candidates.push(pi);
                    } else if rank == best_rank {
                        candidates.push(pi);
                    }
                }
                let terminal = next_stage[r] + 1 == row.count;
                if candidates.is_empty() {
                    if terminal {
                        return Err(format!("missing progressive target {:?}", row.task));
                    }
                    next_stage[r] += 1;
                    next.push(r);
                    continue;
                }
                if best_rank == 1 || terminal {
                    if let Some(ti) = row.task {
                        let (mut best, mut best_cost, mut best_code) =
                            (None, f64::INFINITY, Vec::new());
                        for pi in candidates {
                            let p = self.paths[pi];
                            let code = if p.fixed != 0 {
                                vec![p.fixed]
                            } else {
                                decode(p.signature)
                            };
                            let shifts = code
                                .iter()
                                .enumerate()
                                .filter(|&(i, c)| {
                                    c.is_ascii_uppercase()
                                        && (i == 0 || !code[i - 1].is_ascii_uppercase())
                                })
                                .count();
                            let physical: Vec<_> =
                                code.iter().map(u8::to_ascii_uppercase).collect();
                            let cost = *cache
                                .entry(Key::new(&physical))
                                .or_insert_with(|| motor.cost(&physical))
                                + first_key_ms
                                + shifts as f64 * shift_ms
                                + ((best_rank - 1) / 6) as f64 * 150.0
                                + if best_rank > 1 { 150.0 } else { 0.0 };
                            if cost < best_cost
                                || (cost == best_cost
                                    && (code < best_code
                                        || (code == best_code
                                            && p.aux
                                                < best
                                                    .map(|i: usize| self.paths[i].aux)
                                                    .unwrap_or(u8::MAX))))
                            {
                                best = Some(pi);
                                best_cost = cost;
                                best_code = code;
                            }
                        }
                        outcomes[ti] = Some((best.unwrap(), best_rank, best_cost));
                    }
                    finished.push(row.target);
                } else {
                    next_stage[r] += 1;
                    next.push(r);
                }
            }
            for id in finished {
                remaining[id] -= 1;
            }
            active = next;
            if let Some(t) = route_start {
                route_ms += t.elapsed().as_secs_f64() * 1000.0;
            }
        }
        if !active.is_empty() {
            return Err("unresolved progressive rows".into());
        }
        let mut tracks: [Track; 5] = std::array::from_fn(|_| Track::default());
        let mut details = Vec::new();
        let audit_tasks = options["auditTasks"]
            .as_array()
            .cloned()
            .unwrap_or_default();
        let mut audit = Vec::new();
        for (ti, v) in outcomes.iter().enumerate() {
            let (pi, rank, m) = v.ok_or("unresolved scored task")?;
            let p = self.paths[pi];
            let code = if p.fixed != 0 {
                vec![p.fixed]
            } else {
                decode(p.signature)
            };
            let shifts = code
                .iter()
                .enumerate()
                .filter(|&(i, c)| {
                    c.is_ascii_uppercase() && (i == 0 || !code[i - 1].is_ascii_uppercase())
                })
                .count();
            let pages = (rank - 1) / 6;
            let sel = usize::from(rank > 1);
            let k = code.len() + shifts + pages + 1;
            let cognitive = p.aux as f64 * 300.0
                + sel as f64 * (600.0 + (rank - 1) as f64 * 50.0 + pages as f64 * 300.0);
            let t = &mut tracks[d.task_lengths[ti].min(5) - 1];
            let w = d.weights[ti];
            t.tasks += 1;
            t.mass += w;
            t.motor += w * m;
            t.cognitive += w * cognitive;
            t.keys += w * k as f64;
            t.selections += w * sel as f64;
            t.aux += w * p.aux as f64;
            t.length += w * d.task_lengths[ti] as f64;
            if p.fixed != 0 {
                t.one_mass += w;
            }
            if options["allOutcomes"].as_bool() == Some(true) {
                details.push(json!([
                    String::from_utf8_lossy(&code),
                    rank,
                    p.aux,
                    k,
                    m,
                    cognitive,
                    usize::from(p.fixed != 0)
                ]));
            }
            if audit_tasks.iter().any(|v| v.as_u64() == Some(ti as u64)) {
                audit.push(json!({"task":ti,"target":d.targets[ti],"outcome":[String::from_utf8_lossy(&code),rank,p.aux,k,m,cognitive,usize::from(p.fixed!=0)]}));
            }
        }
        drop(keys);
        drop(eligible);
        drop(remaining);
        drop(active);
        drop(next_stage);
        drop(outcomes);
        drop(cache);
        drop(edge_ranks);
        drop(text_rank);
        drop(signature_next);
        drop(owners);
        drop(selected);
        drop(fixed);
        let score = power_score(&tracks, &options["references"])?;
        Ok(
            json!({"id":request["id"],"scheme":d.id,"taskHash":d.task_hash,"algorithm":"progressive","abaSelectable":aba_selectable,"lengthBalance":balanced,"standardFixed":options["standardFixed"].as_bool().unwrap_or(false),"tracks":tracks,"score":score,"audit":audit,"allOutcomes":if details.is_empty(){Value::Null}else{json!(details)},"buildSeconds":build_seconds,"seconds":began.elapsed().as_secs_f64(),"profile":{"bucketMs":bucket_ms,"balanceMs":balance_ms,"routeMs":route_ms}}),
        )
    }
}
fn key_at(key: Key, i: usize) -> u8 {
    let bit = i * 6;
    let word = bit / 64;
    let shift = bit % 64;
    let mut v = key.0[word] >> shift;
    if shift > 58 {
        v |= key.0[word + 1] << (64 - shift);
    }
    (v & 63) as u8
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn packed_keys_preserve_case_and_all_word_boundaries() {
        for n in 1..=30 {
            let code: Vec<_> = (0..n)
                .map(|i| {
                    if i % 3 == 0 {
                        b'A' + (i % 26) as u8
                    } else {
                        b'a' + (i % 26) as u8
                    }
                })
                .collect();
            let key = Key::new(&code);
            for (i, &c) in code.iter().enumerate() {
                assert_eq!(
                    key_at(key, i),
                    if c.is_ascii_uppercase() {
                        c - b'A' + 26
                    } else {
                        c - b'a'
                    }
                );
            }
            assert_ne!(key, Key::new(&code[..n - 1]));
        }
    }
    #[test]
    fn page_balance_matches_javascript_golden() {
        let mut seed = 0x61ffu32;
        let mut next = || {
            seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
            seed
        };
        let mut hash = 2166136261u32;
        for _ in 0..399 {
            let n = 1 + (next() % 400) as usize;
            let lengths: Vec<_> = (0..n).map(|_| 1 + (next() % 8) as usize).collect();
            let mut rows: Vec<_> = (0..n).collect();
            for i in (1..n).rev() {
                let j = next() as usize % (i + 1);
                rows.swap(i, j);
            }
            for id in balance(rows, &lengths) {
                hash = (hash ^ ((id + 1) as u32)).wrapping_mul(16777619);
            }
            hash = (hash ^ 0xffffffff).wrapping_mul(16777619);
        }
        assert_eq!(hash, 0xf88fe8cd);
    }
}
