// Hide the console window in release builds (kept in debug for logs).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tdlist_lib::run()
}
