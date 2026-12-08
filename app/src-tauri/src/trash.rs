//! Delete a video (first video fixes, part 8, DECISIONS 212): a ONE Video's folder goes to the
//! recycle bin (Windows), the Trash (macOS) or the desktop's trash (Linux), never deleted for good.
//! The `trash` crate (MIT) is the one platform adapter; everything else here is plain checks.

use std::path::{Path, PathBuf};

/// Moves one folder to the system's trash. The only place that calls the `trash` crate.
pub fn to_trash(p: &Path) -> Result<(), String> {
    trash::delete(p).map_err(|e| format!("The video could not be moved to the recycle bin: {e}"))
}

/// Checks the folder is a video of this app inside the projects folder and no job works on it,
/// then hands it to `bin` (to_trash in the app, a stand-in in the tests). Returns the folder.
pub fn delete_video_with(dir: &str, projects_root: &Path, busy: &[String], bin: impl Fn(&Path) -> Result<(), String>) -> Result<PathBuf, String> {
    let canon = |p: &Path| std::fs::canonicalize(p).map(crate::runner::plain_path).map_err(|_| "This video is no longer on this computer.".to_string());
    let p = canon(Path::new(dir))?;
    let root = canon(projects_root).map_err(|_| "The projects folder set in Settings is missing.".to_string())?;
    if p == root || !p.starts_with(&root) {
        return Err("That video is not inside the projects folder set in Settings.".into());
    }
    if !p.join("project.json").is_file() {
        return Err("This folder is not a video, so it was not touched.".into());
    }
    if busy.iter().any(|b| canon(Path::new(b)).is_ok_and(|c| c == p)) {
        return Err("A job is working on this video. Stop it on the Jobs list, or wait until it is done.".into());
    }
    bin(&p)?;
    Ok(p)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    fn root() -> PathBuf {
        let r = std::env::temp_dir().join(format!("itv-trash-{}-{}", std::process::id(), std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        std::fs::create_dir_all(r.join("ZG").join("video-1")).unwrap();
        std::fs::write(r.join("ZG").join("video-1").join("project.json"), "{}").unwrap();
        std::fs::create_dir_all(r.join("ZG").join("not-a-video")).unwrap();
        r
    }

    #[test]
    fn a_video_goes_to_the_bin_and_nothing_else() {
        let r = root();
        let sent = RefCell::new(Vec::<PathBuf>::new());
        let bin = |p: &Path| {
            sent.borrow_mut().push(p.to_path_buf());
            Ok(())
        };
        let video = r.join("ZG").join("video-1");
        let got = delete_video_with(video.to_str().unwrap(), &r, &[], bin).unwrap();
        assert_eq!(sent.borrow().len(), 1, "one folder to the bin");
        assert!(sent.borrow()[0].ends_with("video-1"));
        assert_eq!(got, sent.borrow()[0]);
        assert!(video.exists(), "this code never deletes by itself; only the bin takes it");

        // refused: not a video, the projects folder itself, outside it, a running job, gone
        let refuse = |d: PathBuf, busy: &[String]| delete_video_with(d.to_str().unwrap(), &r, busy, bin).unwrap_err();
        assert!(refuse(r.join("ZG").join("not-a-video"), &[]).contains("not a video"));
        assert!(refuse(r.clone(), &[]).contains("not inside"));
        assert!(refuse(std::env::temp_dir(), &[]).contains("not inside"));
        assert!(refuse(video.clone(), &[video.to_string_lossy().into_owned()]).contains("A job is working"));
        assert!(refuse(r.join("ZG").join("gone"), &[]).contains("no longer"));
        assert_eq!(sent.borrow().len(), 1, "nothing refused reached the bin");
        // a bin that fails says so, and the folder stays
        let e = delete_video_with(video.to_str().unwrap(), &r, &[], |_| Err("The video could not be moved to the recycle bin: no bin".into())).unwrap_err();
        assert!(e.contains("recycle bin"));
        assert!(video.exists());
        std::fs::remove_dir_all(&r).unwrap();
    }
}
