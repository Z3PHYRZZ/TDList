//! Snapshot bridge for native home widgets (Android Glance / desktop tray).
//! The WebView writes a small JSON file native code can read without touching SQLite.

use serde::Serialize;

#[derive(Debug, Serialize, Clone, PartialEq)]
pub struct WidgetTask {
    pub id: String,
    pub title: String,
    pub due_at: Option<i64>,
    pub priority: i32,
    pub completed: bool,
}

#[derive(Debug, Serialize)]
struct Snapshot<'a> {
    generated_at: i64,
    tasks: &'a [WidgetTask],
}

/// Serialize a snapshot. Kept pure for unit testing.
pub fn serialize_snapshot(tasks: &[WidgetTask], now: i64) -> Result<String, String> {
    serde_json::to_string(&Snapshot { generated_at: now, tasks })
        .map_err(|e| e.to_string())
}

/// Atomically write the snapshot into app-data (temp file + rename).
pub fn write_snapshot(dir: &std::path::Path, tasks: &[WidgetTask], now: i64) -> Result<std::path::PathBuf, String> {
    std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let final_path = dir.join("today_tasks.json");
    let tmp_path = dir.join("today_tasks.json.tmp");
    let json = serialize_snapshot(tasks, now)?;
    std::fs::write(&tmp_path, json).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp_path, &final_path).map_err(|e| e.to_string())?;
    Ok(final_path)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn t(id: &str) -> WidgetTask {
        WidgetTask { id: id.into(), title: format!("Task {id}"), due_at: Some(123), priority: 2, completed: false }
    }

    #[test]
    fn snapshot_contains_only_widget_fields() {
        let json = serialize_snapshot(&[t("a")], 999).unwrap();
        assert!(json.contains("\"id\":\"a\""));
        assert!(json.contains("\"title\":\"Task a\""));
        assert!(json.contains("\"generated_at\":999"));
        assert!(!json.contains("notes"));
        assert!(!json.contains("attachments"));
    }

    #[test]
    fn write_is_atomic_and_replaces_previous_snapshot() {
        let dir = std::env::temp_dir().join(format!("tdlist-widget-test-{}", std::process::id()));
        let p1 = write_snapshot(&dir, &[t("a")], 1).unwrap();
        let first = std::fs::read_to_string(&p1).unwrap();
        assert!(first.contains("Task a"));
        let p2 = write_snapshot(&dir, &[t("b")], 2).unwrap();
        let second = std::fs::read_to_string(&p2).unwrap();
        assert!(second.contains("Task b"));
        assert!(!second.contains("Task a"));
        assert!(!dir.join("today_tasks.json.tmp").exists());
        let _ = std::fs::remove_dir_all(&dir);
    }
}
