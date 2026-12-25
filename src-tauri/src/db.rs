use rusqlite::Connection;
#[cfg(test)]
use rusqlite::params as sqlparams;
use std::sync::Mutex;
use tauri::Manager;

pub const MIGRATION_SQL: &str = include_str!("../migrations/001_init.sql");

pub struct Db(pub Mutex<Connection>);

impl Db {
    pub fn open(path: &str) -> Result<Self, rusqlite::Error> {
        let conn = Connection::open(path)?;
        conn.execute_batch(MIGRATION_SQL)?;
        // Safe no-op when the column already exists (fresh or upgraded DB).
        let _ = conn.execute_batch("ALTER TABLE tasks ADD COLUMN remind_at INTEGER;");
        Ok(Self(Mutex::new(conn)))
    }
}

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct TaskDto {
    pub id: String,
    pub title: String,
    pub notes: String,
    pub due_at: Option<i64>,
    pub priority: i32,
    pub tags_json: String,
    pub completed: i32,
    pub completed_at: Option<i64>,
    pub recurrence: Option<String>,
    pub sort_order: i32,
    pub created_at: i64,
    pub updated_at: i64,
    pub remind_at: Option<i64>,
}

pub fn init(app: &tauri::AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let dir = app.path().app_data_dir()?;
    std::fs::create_dir_all(&dir)?;
    let db = Db::open(dir.join("tdlist.db").to_str().unwrap())?;
    app.manage(Mutex::new(db));
    Ok(())
}

pub fn row_to_task(row: &rusqlite::Row<'_>) -> rusqlite::Result<TaskDto> {
    Ok(TaskDto {
        id: row.get(0)?, title: row.get(1)?, notes: row.get(2)?, due_at: row.get(3)?,
        priority: row.get(4)?, tags_json: row.get(5)?, completed: row.get(6)?,
        completed_at: row.get(7)?, recurrence: row.get(8)?, sort_order: row.get(9)?,
        created_at: row.get(10)?, updated_at: row.get(11)?, remind_at: row.get(12)?,
    })
}

pub const TASK_COLUMNS: &str = "id,title,notes,due_at,priority,tags_json,completed,completed_at,recurrence,sort_order,created_at,updated_at,remind_at";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migration_creates_all_tables_and_indexes() {
        let db = Db::open(":memory:").expect("migration must succeed");
        let conn = db.0.lock().unwrap();
        for table in ["tasks", "attachments", "pomodoro_state"] {
            let count: i64 = conn.query_row(
                "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=?1",
                sqlparams![table], |r| r.get(0)).unwrap();
            assert_eq!(count, 1, "table {table} missing");
        }
        for idx in ["idx_tasks_due_at", "idx_tasks_completed", "idx_attachments_task_id"] {
            let count: i64 = conn.query_row(
                "SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND name=?1",
                sqlparams![idx], |r| r.get(0)).unwrap();
            assert_eq!(count, 1, "index {idx} missing");
        }
    }

    #[test]
    fn crud_round_trip_on_in_memory_db() {
        let db = Db::open(":memory:").unwrap();
        let conn = db.0.lock().unwrap();
        let now = 1_700_000_000_000i64;
        conn.execute(
            "INSERT INTO tasks (id,title,notes,created_at,updated_at) VALUES (?1,?2,'',?3,?3)",
            sqlparams!["t1", "Buy milk", now]).unwrap();
        let title: String = conn.query_row("SELECT title FROM tasks WHERE id='t1'", [], |r| r.get(0)).unwrap();
        assert_eq!(title, "Buy milk");
        conn.execute("UPDATE tasks SET completed=1 WHERE id='t1'", []).unwrap();
        let done: i32 = conn.query_row("SELECT completed FROM tasks WHERE id='t1'", [], |r| r.get(0)).unwrap();
        assert_eq!(done, 1);
        conn.execute("DELETE FROM tasks WHERE id='t1'", []).unwrap();
        let count: i64 = conn.query_row("SELECT COUNT(*) FROM tasks", [], |r| r.get(0)).unwrap();
        assert_eq!(count, 0);
    }
}
