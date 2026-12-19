//! Flat, little-endian u32 interchange. No references cross a Wasm call.
//! One instance per JS worker. The host copies input before invoking a solver.
use std::cell::RefCell;

thread_local! {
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
    let mut suffix = vec![Vec::<State>::new(); len + 1];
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
            if mode == 0 {
                // For equal physical cost prefer direct tail keys, then fewer words.
                extra[3..].copy_from_slice(&[-(fixed as i64), 1, 0, 0, 0]);
            }
            if mode == 2 {
                extra.swap(1, 2);
            }
            let cost = std::array::from_fn(|i| rest.cost[i] + extra[i]);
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
    let mut path = Vec::new();
    let mut offset = 0;
    while offset < len {
        path.push((node.edge as u32) * 2 + node.space as u32);
        offset = buf[node.edge * STRIDE + 1] as usize;
        node = suffix[offset][node.next];
    }
    buf[..path.len()].copy_from_slice(&path);
    path.len()
}

#[no_mangle]
pub extern "C" fn path(len: usize, mode: u32) -> usize {
    IO.with_borrow_mut(|buf| choose(buf, len, mode))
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

#[no_mangle]
pub extern "C" fn single(force_space: u32) {
    IO.with_borrow_mut(|buf| singles(buf, force_space != 0))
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
