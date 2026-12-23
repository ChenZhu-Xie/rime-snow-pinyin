use std::io;

/// Release descriptors passed through the background shell by the input method.
/// Never run this in the launcher library or in the input method itself.
///
/// # Safety
/// Call only at single-threaded executable startup, before taking ownership of
/// any non-standard descriptors. No other thread may open or reuse descriptors.
pub(crate) unsafe fn close_host_descriptors() -> io::Result<()> {
    // Use the live descriptor list, not the current soft limit: the parent
    // might have lowered that limit after opening a high-numbered descriptor.
    let directory = if cfg!(target_os = "linux") {
        "/proc/self/fd"
    } else {
        "/dev/fd"
    };
    let mut descriptors = Vec::new();
    for entry in std::fs::read_dir(directory)? {
        if let Ok(fd) = entry?.file_name().to_string_lossy().parse::<libc::c_int>()
            && fd > libc::STDERR_FILENO
        {
            descriptors.push(fd);
        }
    }
    // The directory iterator is now dropped. Its own descriptor may appear
    // in the snapshot; do not close it twice or touch runtime-owned CLOEXEC fds.
    for fd in descriptors {
        // SAFETY: F_GETFD takes no third argument and only inspects the number.
        let flags = unsafe { libc::fcntl(fd, libc::F_GETFD) };
        if flags == -1 {
            let error = io::Error::last_os_error();
            if error.raw_os_error() == Some(libc::EBADF) {
                continue;
            }
            return Err(error);
        }
        // SAFETY: the caller guarantees exclusive access to inherited fds.
        if flags & libc::FD_CLOEXEC == 0 && unsafe { libc::close(fd) } == -1 {
            return Err(io::Error::last_os_error());
        }
    }
    Ok(())
}
