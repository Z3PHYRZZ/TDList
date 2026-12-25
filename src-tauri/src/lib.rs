mod commands;
mod db;
mod widget;

use tauri_plugin_sql::{Migration, MigrationKind};

pub const MIGRATIONS: fn() -> Vec<Migration> = || {
    vec![Migration {
        version: 1,
        description: "create_initial_schema",
        sql: db::MIGRATION_SQL,
        kind: MigrationKind::Up,
    }]
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_sql::Builder::default().add_migrations("sqlite:tdlist.db", MIGRATIONS()).build())
        .setup(|app| {
            db::init(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_tasks,
            commands::create_task,
            commands::update_task,
            commands::delete_task,
            commands::list_attachments,
            commands::list_all_attachments,
            commands::record_attachment,
            commands::remove_attachment,
            commands::get_pomodoro,
            commands::save_pomodoro,
            commands::open_attachment,
            commands::refresh_widgets,
        ])
        .run(tauri::generate_context!())
        .expect("error while running TDList");
}
