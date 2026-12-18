// A Lua C function that needs no Lua symbols or version-specific Lua ABI calls.
// Loading this DLL lets Weasel start the GUI without a synchronous console shell.
#[cfg(target_os = "windows")]
mod windows {
    use std::ffi::{OsString, c_void};
    use std::io::Write;
    use std::os::windows::ffi::{OsStrExt, OsStringExt};
    use std::path::PathBuf;

    use windows_sys::Win32::Foundation::CloseHandle;
    use windows_sys::Win32::System::Com::CoTaskMemFree;
    use windows_sys::Win32::System::LibraryLoader::{
        GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS, GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT,
        GetModuleFileNameW, GetModuleHandleExW,
    };
    use windows_sys::Win32::System::Threading::{
        CREATE_NO_WINDOW, CreateProcessW, PROCESS_INFORMATION, STARTUPINFOW,
    };
    use windows_sys::Win32::UI::Shell::{
        FOLDERID_Desktop, KF_FLAG_DONT_VERIFY, SHGetKnownFolderPath,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::GetForegroundWindow;

    fn library_path() -> std::io::Result<PathBuf> {
        let mut module = std::ptr::null_mut();
        let mut buffer = vec![0u16; 32768];
        // The function's address identifies this DLL, rather than the host Weasel EXE.
        if unsafe {
            GetModuleHandleExW(
                GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS
                    | GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT,
                snow_keymap_launch as *const () as *const u16,
                &mut module,
            )
        } == 0
        {
            return Err(std::io::Error::last_os_error());
        }
        let length =
            unsafe { GetModuleFileNameW(module, buffer.as_mut_ptr(), buffer.len() as u32) };
        if length == 0 || length as usize >= buffer.len() {
            return Err(std::io::Error::last_os_error());
        }
        Ok(PathBuf::from(OsString::from_wide(
            &buffer[..length as usize],
        )))
    }

    fn desktop_path() -> std::io::Result<PathBuf> {
        let mut pointer = std::ptr::null_mut();
        // Read the current user's redirected folder without probing a possibly offline network path.
        let result = unsafe {
            SHGetKnownFolderPath(
                &FOLDERID_Desktop,
                KF_FLAG_DONT_VERIFY as u32,
                std::ptr::null_mut(),
                &mut pointer,
            )
        };
        let path = if result >= 0 && !pointer.is_null() {
            let mut length = 0;
            while unsafe { *pointer.add(length) } != 0 {
                length += 1;
            }
            Some(PathBuf::from(OsString::from_wide(unsafe {
                std::slice::from_raw_parts(pointer, length)
            })))
        } else {
            None
        };
        unsafe {
            CoTaskMemFree(pointer.cast());
        }
        path.ok_or_else(|| {
            std::io::Error::other(format!("desktop folder lookup failed: {result:#x}"))
        })
    }

    fn write_desktop_path() -> std::io::Result<()> {
        let directory = std::env::var_os("TEMP")
            .or_else(|| std::env::var_os("TMPDIR"))
            .or_else(|| std::env::var_os("TMP"))
            .map(PathBuf::from)
            .ok_or(std::io::ErrorKind::NotFound)?;
        // Truncate first: a failed lookup must not leave a previous path looking current.
        let mut file = std::fs::File::create(directory.join("snow-pinyin-desktop-path.txt"))?;
        file.write_all(desktop_path()?.to_string_lossy().as_bytes())
    }

    fn launch(channel: &str) -> std::io::Result<()> {
        // Capture the user's window before process startup can change foreground focus.
        let focused_window = unsafe { GetForegroundWindow() } as usize;
        let library = library_path()?;
        let directory = library.parent().ok_or(std::io::ErrorKind::InvalidInput)?;
        let helper = directory.join("snow-keymap-windows.exe");
        let user_dir = directory
            .ancestors()
            .nth(3)
            .ok_or(std::io::ErrorKind::InvalidInput)?;
        let temporary = std::env::var_os("TEMP")
            .or_else(|| std::env::var_os("TMPDIR"))
            .or_else(|| std::env::var_os("TMP"))
            .map(PathBuf::from)
            .unwrap_or_else(|| user_dir.to_owned());
        let command_file = temporary.join(format!("snow-pinyin-{channel}.command"));
        let executable: Vec<_> = helper.as_os_str().encode_wide().chain(Some(0)).collect();
        // Both paths end with filenames, so quoted arguments cannot end in a backslash.
        let arguments = format!(
            "\"{}\" --command-file \"{}\" --focus-window {}",
            helper.display(),
            command_file.display(),
            focused_window,
        );
        let mut arguments: Vec<_> = arguments.encode_utf16().chain(Some(0)).collect();
        let startup = STARTUPINFOW {
            cb: std::mem::size_of::<STARTUPINFOW>() as u32,
            ..Default::default()
        };
        let mut process = PROCESS_INFORMATION::default();
        // No shell, console allocation, inherited handles, or wait for GUI initialization.
        if unsafe {
            CreateProcessW(
                executable.as_ptr(),
                arguments.as_mut_ptr(),
                std::ptr::null(),
                std::ptr::null(),
                0,
                CREATE_NO_WINDOW,
                std::ptr::null(),
                std::ptr::null(),
                &startup,
                &mut process,
            )
        } == 0
        {
            return Err(std::io::Error::last_os_error());
        }
        unsafe {
            CloseHandle(process.hThread);
            CloseHandle(process.hProcess);
        }
        Ok(())
    }

    // Lua owns the state. Do not dereference it or link against the host's Lua version.
    #[unsafe(no_mangle)]
    pub extern "C" fn snow_keymap_launch(_lua_state: *mut c_void) -> i32 {
        let _ = launch("keymap-v2");
        0
    }

    #[unsafe(no_mangle)]
    pub extern "C" fn snow_shortcuts_launch(_lua_state: *mut c_void) -> i32 {
        let _ = launch("shortcuts-v1");
        0
    }

    // A distinct DLL filename can be updated without replacing the running keymap launcher.
    // The zero-result Lua callback never accesses a Lua ABI or starts a child process.
    #[unsafe(no_mangle)]
    pub extern "C" fn snow_desktop_path(_lua_state: *mut c_void) -> i32 {
        let _ = write_desktop_path();
        0
    }

    #[cfg(test)]
    mod tests {
        #[test]
        fn redirected_desktop_is_absolute_and_stable() {
            let first = super::desktop_path().expect("current user's desktop");
            assert!(first.is_absolute());
            assert_eq!(first, super::desktop_path().unwrap());
        }
    }
}
