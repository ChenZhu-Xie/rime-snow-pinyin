//! Flat u32 interchange. No references cross a host call.
//! One instance per JS worker. The host copies input before invoking a solver.
use std::cell::RefCell;

thread_local! {
    static SCRATCH: RefCell<(Vec<Vec<State>>, Vec<u32>)> = const { RefCell::new((Vec::new(), Vec::new())) };
    static IO: RefCell<Vec<u32>> = const { RefCell::new(Vec::new()) };
}

#[no_mangle]
pub extern "C" fn reserve(words: usize) -> *mut u32 {
    IO.with_borrow_mut(|buf| {
        buf.resize(words, 0);
        buf.as_mut_ptr()
    })
}

const STRIDE: usize = 12;
#[derive(Clone, Copy, Default)]
struct State {
    first: u32,
    cost: [i64; 8],
    edge: usize,
    next: usize,
    space: bool,
}

// Edges are grouped by descending start. Ties retain insertion order, including
// the order in which the first keys of successor paths were discovered.
fn choose(buf: &mut [u32], len: usize, mode: u32) -> usize {
    SCRATCH.with_borrow_mut(|(suffix, path)| {
        if suffix.len() <= len {
            suffix.resize_with(len + 1, Vec::new);
        }
        for row in &mut suffix[..=len] {
            row.clear();
        }
        path.clear();
        suffix[len].push(State::default());
        for (id, e) in buf.chunks_exact(STRIDE).enumerate() {
            let [start, end, first, confirm, lo, hi, missing, picks, base, raw, fixed, shifts] =
                <[u32; STRIDE]>::try_from(e).unwrap();
            let (left, right) = suffix.split_at_mut(end as usize);
            let here = &mut left[start as usize];
            let mask = (hi as u64) << 32 | lo as u64;
            for (next, rest) in right[0].iter().enumerate() {
                let space = confirm != 0 && mask & (1_u64 << rest.first) == 0;
                let keys = base as i64 + space as i64;
                let mut extra = [
                    missing as i64,
                    picks as i64,
                    keys,
                    raw as i64,
                    1,
                    -(fixed as i64),
                    space as i64,
                    shifts as i64,
                ];
                if matches!(mode, 0 | 6..=8) {
                    // For equal physical cost prefer direct tail keys, then fewer words.
                    extra[3..].copy_from_slice(&[-(fixed as i64), 1, 0, 0, 0]);
                }
                if matches!(mode, 2 | 6..=8) {
                    extra.swap(1, 2);
                }
                if mode == 7 {
                    // After keys, minimize tokens before selections and shortcuts.
                    extra[2..5].rotate_right(1);
                }
                let cost: [i64; 8] = std::array::from_fn(|i| rest.cost[i] + extra[i]);
                if mode == 8 {
                    // Retain every first-key class for the longest viable match.
                    if let Some(old) = here.first() {
                        let old_end = buf[old.edge * STRIDE + 1];
                        match (cost[0], old_end).cmp(&(old.cost[0], end)) {
                            std::cmp::Ordering::Less => here.clear(),
                            std::cmp::Ordering::Greater => continue,
                            std::cmp::Ordering::Equal => {}
                        }
                    }
                }
                let candidate = State {
                    first,
                    cost,
                    edge: id,
                    next,
                    space,
                };
                if let Some(old) = here.iter_mut().find(|s| s.first == first) {
                    if cost < old.cost {
                        *old = candidate;
                    }
                } else {
                    here.push(candidate);
                }
            }
        }
        let Some(mut node) = suffix[0].iter().min_by_key(|s| s.cost).copied() else {
            return 0;
        };
        // Backtracking runs in reverse edge order. Record choices before overwriting input.

        let mut offset = 0;
        while offset < len {
            path.push((node.edge as u32) * 2 + node.space as u32);
            offset = buf[node.edge * STRIDE + 1] as usize;
            node = suffix[offset][node.next];
        }
        buf[..path.len()].copy_from_slice(path);
        path.len()
    })
}

#[no_mangle]
pub extern "C" fn path(len: usize, mode: u32) -> usize {
    IO.with_borrow_mut(|buf| dispatch(buf, len, mode))
}

// Return both unrestricted and selection-priority winners in one pass.
// Each pair is (encoding, continuous input), first minimum wins ties.
fn singles(buf: &mut [u32], force_space: bool) {
    let mut best = [(u64::MAX, 0); 4];
    for (i, row) in buf.chunks_exact(4).enumerate() {
        let base = row[0] as u64 + row[1] as u64 + row[2] as u64;
        let stream = base + (force_space || row[3] == 0) as u64;
        for k in [0, 2] {
            if k == 2 && (row[1] != 0 || row[2] != 0) {
                continue;
            }
            for (j, cost) in [base, stream].into_iter().enumerate() {
                if cost < best[k + j].0 {
                    best[k + j] = (cost, i as u32 + 1);
                }
            }
        }
    }
    for (dest, (_, idx)) in buf.iter_mut().zip(best) {
        *dest = idx;
    }
}

// Packed dictionary followed by length-prefixed Han segments. The ten cost
// fields are the same as choose() without start/end. Store row ranges into
// the input instead of copying alternatives into each trie node.
fn corpus(buf: &mut [u32], mode: u32) -> usize {
    use std::collections::HashMap;
    let mut links = HashMap::new();
    let mut nodes = vec![(0, 0, 0u32)];
    let mut p = 1;
    let mut id = 0;
    for _ in 0..buf[0] {
        let end = p + 1 + buf[p] as usize;
        let mut node = 0;
        for &cp in &buf[p + 1..end] {
            node = *links.entry((node, cp)).or_insert_with(|| {
                nodes.push((0, 0, 0));
                nodes.len() - 1
            });
        }
        let n = buf[end] as usize;
        nodes[node] = (end + 1, n, id);
        id += n as u32;
        p = end + 1 + n * (STRIDE - 2);
    }
    let mut out = Vec::new();
    let mut edges = Vec::new();
    let mut ids = Vec::new();
    while p < buf.len() {
        let len = buf[p] as usize;
        p += 1;
        let line = &buf[p..p + len];
        p += len;
        edges.clear();
        ids.clear();
        for i in (0..len).rev() {
            let mut node = 0;
            for (j, &cp) in line.iter().enumerate().skip(i) {
                let Some(&child) = links.get(&(node, cp)) else {
                    break;
                };
                node = child;
                let (start, count, base) = nodes[node];
                for k in 0..count {
                    let offset = start + k * (STRIDE - 2);
                    edges.extend([i as u32, j as u32 + 1]);
                    edges.extend_from_slice(&buf[offset..offset + STRIDE - 2]);
                    ids.push(base + k as u32);
                }
            }
        }
        let count = choose(&mut edges, len, mode);
        out.push(count as u32);
        for &packed in &edges[..count] {
            out.push(ids[(packed >> 1) as usize] * 2 + (packed & 1));
        }
    }
    buf[..out.len()].copy_from_slice(&out);
    out.len()
}
fn dispatch(buf: &mut [u32], len: usize, mode: u32) -> usize {
    match mode {
        0..=2 | 6..=8 => choose(buf, len, mode),
        3 => {
            singles(buf, len != 0);
            4
        }
        4 | 5 => corpus(buf, mode - 3),
        _ => 0,
    }
}

// The host owns the aligned array for this synchronous call only.
#[cfg(not(target_arch = "wasm32"))]
#[no_mangle]
pub unsafe extern "C" fn bench_run(data: *mut u32, words: u32, len: u32, mode: u32) -> u32 {
    if words == 0 {
        return 0;
    }
    let buf = std::slice::from_raw_parts_mut(data, words as usize);
    dispatch(buf, len as usize, mode) as u32
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn selection_priority() {
        let edges = [
            1, 2, 1, 1, 0, 0, 0, 0, 2, 2, 0, 0, 0, 1, 1, 1, 2, 0, 0, 0, 2, 2, 0, 0, 0, 2, 1, 0, 0,
            0, 0, 1, 2, 1, 0, 0,
        ];
        let mut a = edges;
        assert_eq!(choose(&mut a, 2, 1), 2);
        assert_eq!(&a[..2], &[2, 1]);
        let mut b = edges;
        assert_eq!(choose(&mut b, 2, 2), 1);
        assert_eq!(b[0], 4);
    }
    #[test]
    fn two_tracks() {
        let mut a = [1, 0, 1, 0, 3, 0, 0, 1];
        singles(&mut a, false);
        assert_eq!(&a[..4], &[1, 1, 2, 2]);
    }
}
