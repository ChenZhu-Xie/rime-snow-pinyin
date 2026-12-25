// A Lua C function that needs no Lua symbols or version-specific Lua ABI calls.
// Loading this DLL lets Weasel start the GUI without a synchronous console shell.
#[cfg(target_os = "windows")]
mod windows {
    use std::ffi::{OsString, c_void};
    use std::os::windows::ffi::{OsStrExt, OsStringExt};
    use std::path::{Path, PathBuf};

    use windows_sys::Win32::Foundation::CloseHandle;
    use windows_sys::Win32::System::LibraryLoader::{
        GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS, GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT,
        GetModuleFileNameW, GetModuleHandleExW,
    };
    use windows_sys::Win32::System::Threading::{
        CREATE_NO_WINDOW, CreateProcessW, PROCESS_INFORMATION, STARTUPINFOW,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::GetForegroundWindow;

    fn launch_arguments(
        directory: &Path,
        channel: &str,
        focus: usize,
    ) -> std::io::Result<(Vec<u16>, Vec<u16>)> {
        let invalid = std::io::ErrorKind::InvalidInput;
        let mut user_dir = directory;
        for component in ["bin", "snow", "lua"] {
            if user_dir.file_name() != Some(component.as_ref()) {
                return Err(invalid.into());
            }
            user_dir = user_dir.parent().ok_or(invalid)?;
        }
        if !user_dir.is_absolute()
            || directory
                .as_os_str()
                .encode_wide()
                .any(|c| c == 0 || c == 34)
            || !matches!(channel, "keymap-v2" | "shortcuts-v1")
        {
            return Err(invalid.into());
        }
        let helper = directory.join("snow-keymap-windows.exe");
        let command = user_dir.join(format!("snow-pinyin-{channel}.command"));
        // Keep native UTF-16, including unpaired surrogates. Both quoted paths end in filenames.
        let executable = helper.as_os_str().encode_wide().chain(Some(0)).collect();
        let mut args = OsString::from("\"");
        args.push(helper);
        args.push("\" --command-file \"");
        args.push(command);
        args.push(format!(
            "\" --focus-window {focus} --host-pid {}",
            std::process::id()
        ));
        let args: Vec<_> = args.encode_wide().chain(Some(0)).collect();
        if args.len() > 32767 {
            return Err(invalid.into());
        }
        Ok((executable, args))
    }

    #[test]
    fn launcher_keeps_native_paths_and_requires_install_layout() {
        let mut root = OsString::from(r"D:\中文 空格\");
        root.push(OsString::from_wide(&[0xd800]));
        let directory = PathBuf::from(root).join(r"lua\snow\bin");
        for channel in ["keymap-v2", "shortcuts-v1"] {
            let (exe, args) = launch_arguments(&directory, channel, 123).unwrap();
            assert!(exe.contains(&0xd800));
            assert_eq!(args.iter().filter(|&&c| c == 0xd800).count(), 2);
            assert_eq!(args.last(), Some(&0));
            assert_eq!(args.iter().filter(|&&c| c == 34).count(), 4);
        }
        for path in [
            r"D:\other\bin",
            r#"D:\a"b\lua\snow\bin"#,
            r"relative\lua\snow\bin",
        ] {
            assert!(launch_arguments(Path::new(path), "keymap-v2", 1).is_err());
        }
    }

    fn launch(channel: &str) -> std::io::Result<()> {
        // Capture the user's window before process startup can change foreground focus.
        let focused_window = unsafe { GetForegroundWindow() } as usize;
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
        let library = PathBuf::from(OsString::from_wide(&buffer[..length as usize]));
        let directory = library.parent().ok_or(std::io::ErrorKind::InvalidInput)?;
        let (executable, mut arguments) = launch_arguments(directory, channel, focused_window)?;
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
}
