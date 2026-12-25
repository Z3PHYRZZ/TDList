use crate::db::{row_to_task, Db, TaskDto, TASK_COLUMNS};
use rusqlite::params;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{Manager, State};
use uuid::Uuid;

#[derive(Debug, Deserialize)]
pub struct UpdateTaskInput {
    pub id: String,
    pub title: Option<String>,
    pub notes: Option<String>,
    pub due_at: Option<Option<i64>>,
    pub priority: Option<i32>,
    pub tags: Option<Vec<String>>,
    pub completed: Option<bool>,
    pub recurrence: Option<Option<String>>,
    pub remind_at: Option<Option<i64>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AttachmentDto {
    pub id: String,
    pub task_id: String,
    pub name: String,
    pub path: String,
    pub mime: Option<String>,
    pub size: i64,
    pub created_at: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PomodoroDto {
    pub task_id: String,
    pub phase: String,
    pub remaining_ms: i64,
    pub updated_at: i64,
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).unwrap().as_millis() as i64
}

/// Refresh the snapshot native widgets read. Best-effort: a widget failing
/// must never fail the underlying task mutation.
fn refresh_widget_snapshot(app: &tauri::AppHandle, conn: &rusqlite::Connection) {
    if let Ok(dir) = app.path().app_data_dir() {
        let rows = conn.prepare(&format!(
            "SELECT id,title,due_at,priority,completed FROM tasks WHERE completed=0 AND (due_at IS NULL OR due_at >= strftime('%s','now','localtime')*1000) ORDER BY due_at LIMIT 50"
        ));
        if let Ok(mut stmt) = rows {
            if let Ok(mapped) = stmt.query_map([], |r| Ok(crate::widget::WidgetTask {
                id: r.get(0)?, title: r.get(1)?, due_at: r.get(2)?, priority: r.get(3)?, completed: r.get::<_, i32>(4)? == 1,
            })) {
                let list: Vec<_> = mapped.filter_map(|r| r.ok()).collect();
                let _ = crate::widget::write_snapshot(&dir, &list, now_ms());
            }
        }
    }
}

#[tauri::command]
pub fn list_tasks(db: State<'_, Mutex<Db>>) -> Result<Vec<TaskDto>, String> {
    let conn = db.lock().map_err(|e| e.to_string())?;
    let conn = conn.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare(&format!("SELECT {TASK_COLUMNS} FROM tasks ORDER BY sort_order, created_at"))
        .map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], row_to_task).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_task(app: tauri::AppHandle, db: State<'_, Mutex<Db>>, title: String, notes: String, due_at: Option<i64>, priority: i32, tags: Vec<String>, recurrence: Option<String>, remind_at: Option<i64>) -> Result<TaskDto, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let now = now_ms();
    let id = Uuid::new_v4().to_string();
    let tags_json = serde_json::to_string(&tags).map_err(|e| e.to_string())?;
    let order: i64 = conn.query_row("SELECT COALESCE(MAX(sort_order),0)+1 FROM tasks", [], |r| r.get(0)).unwrap_or(0);
    conn.execute(
        &format!("INSERT INTO tasks ({TASK_COLUMNS}) VALUES (?1,?2,?3,?4,?5,?6,0,NULL,?7,?8,?9,?9,?10)"),
        params![id, title, notes, due_at, priority, tags_json, recurrence, order, now, remind_at],
    ).map_err(|e| e.to_string())?;
    refresh_widget_snapshot(&app, &conn);
    let mut stmt = conn.prepare(&format!("SELECT {TASK_COLUMNS} FROM tasks WHERE id=?1")).map_err(|e| e.to_string())?;
    stmt.query_row([&id], row_to_task).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_task(db: State<'_, Mutex<Db>>, input: UpdateTaskInput) -> Result<Option<TaskDto>, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let now = now_ms();
    let mut sets: Vec<String> = vec!["updated_at=?1".to_string()];
    let mut vals: Vec<rusqlite::types::Value> = vec![now.into()];
    let mut bind = |col: &str, v: rusqlite::types::Value| {
        vals.push(v);
        sets.push(format!("{col}=?{}", vals.len()));
    };
    if let Some(ref t) = input.title { bind("title", t.clone().into()); }
    if let Some(ref n) = input.notes { bind("notes", n.clone().into()); }
    if let Some(v) = input.due_at {
        bind("due_at", v.map(|x| x.into()).unwrap_or(rusqlite::types::Value::Null));
    }
    if let Some(p) = input.priority { bind("priority", p.into()); }
    if let Some(ref tags) = input.tags {
        bind("tags_json", serde_json::to_string(tags).map_err(|e| e.to_string())?.into());
    }
    if let Some(c) = input.completed {
        bind("completed", (c as i32).into());
        bind("completed_at", if c { now.into() } else { rusqlite::types::Value::Null });
    }
    if let Some(v) = input.remind_at {
        bind("remind_at", v.map(|x| x.into()).unwrap_or(rusqlite::types::Value::Null));
    }
    if let Some(v) = input.recurrence {
        bind("recurrence", v.map(|x| x.into()).unwrap_or(rusqlite::types::Value::Null));
    }
    vals.push(input.id.clone().into());
    let where_idx = vals.len();
    let sql = format!("UPDATE tasks SET {} WHERE id=?{}", sets.join(","), where_idx);
    conn.execute(&sql, rusqlite::params_from_iter(vals.iter())).map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare(&format!("SELECT {TASK_COLUMNS} FROM tasks WHERE id=?1")).map_err(|e| e.to_string())?;
    let mut rows = stmt.query([&input.id]).map_err(|e| e.to_string())?;
    match rows.next().map_err(|e| e.to_string())? {
        Some(r) => Ok(Some(row_to_task(r).map_err(|e| e.to_string())?)),
        None => Ok(None),
    }
}

#[tauri::command]
pub fn delete_task(db: State<'_, Mutex<Db>>, id: String) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM tasks WHERE id=?1", params![id]).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn list_attachments(db: State<'_, Mutex<Db>>, task_id: String) -> Result<Vec<AttachmentDto>, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id,task_id,name,path,mime,size,created_at FROM attachments WHERE task_id=?1 ORDER BY created_at")
        .map_err(|e| e.to_string())?;
    let rows = stmt.query_map([&task_id], |r| Ok(AttachmentDto {
        id: r.get(0)?, task_id: r.get(1)?, name: r.get(2)?, path: r.get(3)?,
        mime: r.get(4)?, size: r.get(5)?, created_at: r.get(6)?,
    })).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn record_attachment(db: State<'_, Mutex<Db>>, id: String, task_id: String, name: String, path: String, mime: Option<String>, size: i64) -> Result<AttachmentDto, String> {
    // File bytes are written to app-data by the webview via plugin-fs (handles Android content:// URIs).
    // Here we only accept paths confined to that task's attachments folder.
    attachment_files::safe_id(&task_id).map_err(|e| e.to_string())?;
    attachment_files::safe_id(&id).map_err(|e| e.to_string())?;
    let prefix = format!("attachments/{task_id}/");
    if !path.starts_with(&prefix) || path.contains("..") || path.contains('\\') || size < 0 {
        return Err("invalid attachment path".to_string());
    }
    let now = now_ms();
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    conn.execute("INSERT INTO attachments (id,task_id,name,path,mime,size,created_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
        params![id, task_id, name, path, mime, size, now]).map_err(|e| e.to_string())?;
    Ok(AttachmentDto { id, task_id, name, path, mime, size, created_at: now })
}

#[tauri::command]
pub fn list_all_attachments(db: State<'_, Mutex<Db>>) -> Result<Vec<AttachmentDto>, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT id,task_id,name,path,mime,size,created_at FROM attachments ORDER BY created_at DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |r| Ok(AttachmentDto {
        id: r.get(0)?, task_id: r.get(1)?, name: r.get(2)?, path: r.get(3)?,
        mime: r.get(4)?, size: r.get(5)?, created_at: r.get(6)?,
    })).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn open_attachment(app: tauri::AppHandle, db: State<'_, Mutex<Db>>, id: String) -> Result<String, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let rel: String = conn.query_row("SELECT path FROM attachments WHERE id=?1", params![id], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    let base = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let full = base.join(&rel);
    // Defense in depth: never open outside app-data even if the DB row was tampered with.
    let canonical_base = std::fs::canonicalize(&base).map_err(|e| e.to_string())?;
    let canonical_full = std::fs::canonicalize(&full).map_err(|_| "attachment file missing".to_string())?;
    if !canonical_full.starts_with(&canonical_base) { return Err("attachment path outside app data".into()); }
    canonical_full.to_str().map(|s| s.to_string()).ok_or_else(|| "invalid path".into())
}

#[tauri::command]
pub fn remove_attachment(app: tauri::AppHandle, db: State<'_, Mutex<Db>>, id: String) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let rel: String = conn.query_row("SELECT path FROM attachments WHERE id=?1", params![id], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM attachments WHERE id=?1", params![id]).map_err(|e| e.to_string())?;
    let full = app.path().app_data_dir().map_err(|e| e.to_string())?.join(rel);
    if full.exists() { let _ = std::fs::remove_file(full); }
    Ok(())
}

#[tauri::command]
pub fn get_pomodoro(db: State<'_, Mutex<Db>>, task_id: String) -> Result<Option<PomodoroDto>, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare("SELECT task_id,phase,remaining_ms,updated_at FROM pomodoro_state WHERE task_id=?1")
        .map_err(|e| e.to_string())?;
    let mut rows = stmt.query([&task_id]).map_err(|e| e.to_string())?;
    match rows.next().map_err(|e| e.to_string())? {
        Some(r) => Ok(Some(PomodoroDto {
            task_id: r.get(0).map_err(|e| e.to_string())?,
            phase: r.get(1).map_err(|e| e.to_string())?,
            remaining_ms: r.get(2).map_err(|e| e.to_string())?,
            updated_at: r.get(3).map_err(|e| e.to_string())?,
        })),
        None => Ok(None),
    }
}

#[tauri::command]
pub fn save_pomodoro(db: State<'_, Mutex<Db>>, task_id: String, phase: String, remaining_ms: i64) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let now = now_ms();
    conn.execute("INSERT INTO pomodoro_state (task_id,phase,remaining_ms,updated_at) VALUES (?1,?2,?3,?4) ON CONFLICT(task_id) DO UPDATE SET phase=excluded.phase, remaining_ms=excluded.remaining_ms, updated_at=excluded.updated_at",
        params![task_id, phase, remaining_ms, now]).map_err(|e| e.to_string())?;
    Ok(())
}


/// Pure file operations for attachments, kept separate from Tauri state for testing.
mod attachment_files {
    /// Only accept opaque single-segment ids (UUIDs from our own commands).
    /// Rejects separators, `..`, absolute paths.
    pub fn safe_id(id: &str) -> std::io::Result<()> {
        if id.is_empty() || id.len() > 64 || id.contains('/') || id.bytes().any(|b| b == 92u8)
            || id.contains("..") || std::path::Path::new(id).is_absolute()
            || !id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
            return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, "unsafe id"));
        }
        Ok(())
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn rejects_traversal_ids() {
            assert!(safe_id("../etc").is_err());
            assert!(safe_id("a/b").is_err());
            assert!(safe_id("/etc/evil").is_err());
            assert!(safe_id("a..b").is_err());
            assert!(safe_id("550e8400-e29b-41d4-a716-446655440000").is_ok());
        }
    }
}

#[tauri::command]
pub fn refresh_widgets(app: tauri::AppHandle, db: State<'_, Mutex<Db>>) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    refresh_widget_snapshot(&app, &conn);
    Ok(())
}
