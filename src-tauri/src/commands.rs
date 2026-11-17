use crate::db::{row_to_task, Db, TaskDto, TASK_COLUMNS};
use rusqlite::params;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;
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
pub fn create_task(db: State<'_, Mutex<Db>>, title: String, notes: String, due_at: Option<i64>, priority: i32, tags: Vec<String>, recurrence: Option<String>) -> Result<TaskDto, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let now = now_ms();
    let id = Uuid::new_v4().to_string();
    let tags_json = serde_json::to_string(&tags).map_err(|e| e.to_string())?;
    let order: i64 = conn.query_row("SELECT COALESCE(MAX(sort_order),0)+1 FROM tasks", [], |r| r.get(0)).unwrap_or(0);
    conn.execute(
        &format!("INSERT INTO tasks ({TASK_COLUMNS}) VALUES (?1,?2,?3,?4,?5,?6,0,NULL,?7,?8,?9,?9)"),
        params![id, title, notes, due_at, priority, tags_json, recurrence, order, now],
    ).map_err(|e| e.to_string())?;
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
    if let Some(c) = input.completed { bind("completed", (c as i32).into()); }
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
pub fn add_attachment(db: State<'_, Mutex<Db>>, task_id: String, name: String, path: String, mime: Option<String>, size: i64) -> Result<AttachmentDto, String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    let id = Uuid::new_v4().to_string();
    let now = now_ms();
    conn.execute("INSERT INTO attachments (id,task_id,name,path,mime,size,created_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
        params![id, task_id, name, path, mime, size, now]).map_err(|e| e.to_string())?;
    Ok(AttachmentDto { id, task_id, name, path, mime, size, created_at: now })
}

#[tauri::command]
pub fn remove_attachment(db: State<'_, Mutex<Db>>, id: String) -> Result<(), String> {
    let guard = db.lock().map_err(|e| e.to_string())?;
    let conn = guard.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM attachments WHERE id=?1", params![id]).map_err(|e| e.to_string())?;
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
