// jobs.rs: who may run at the same time (Zoltan, 2026-10-01; docs/identity.md
// 9). The Identity can be switched while work runs, and work of different
// kinds runs side by side:
// - local heavy work (build, check, render, avatar placement) loads this
//   computer: one shared queue, LOCAL_HEAVY_LIMIT at a time;
// - a job that spends a key (script, voice, music, scenes, avatar) runs next
//   to the render, but one key does one job at a time ("it can get mixed
//   up"). Two Identities on the same App key wait for each other; an
//   Identity with its own key does not;
// - everything else (lists, tests, small reads) runs freely.
// The registry also feeds the "Jobs" list in the top bar.

use std::collections::HashSet;
use std::sync::{Condvar, Mutex};

use serde_json::{json, Value};

/// Renders at the same time. A setting later, after a measurement
/// (docs/identity.md 9).
pub const LOCAL_HEAVY_LIMIT: usize = 1;

const LOCAL_HEAVY: &[&str] = &["build-video", "check-video", "avatar-layout", "brand-preview", "motion-preview", "broll-auto-find", "broll-auto-find-checked"];

/// The render has its own lane (DECISIONS 209): it runs below normal priority, so a preview of
/// another video can be built and checked while a long render records its frames. Two renders
/// still go one at a time. The picture check is an AI job now (on request only, with a time
/// cap), not local heavy work: on 2026-12-07 it held the render back for 15 minutes.
const RENDER: &[&str] = &["render-video"];

/// Commands that spend a key on real work. Quick lookups (test a key, list
/// voices or avatars, a cost estimate, a voice sample) are not jobs.
const KEY_JOBS: &[&str] = &[
    "suggest-channel",
    "write-script",
    "research-make",
    "week-batch",
    "keyword-ideas",
    "make-voice",
    "make-music",
    "make-scenes",
    "refill-scene",
    "visual-check",
    "make-avatar",
    "segment-voice",
    "segment-make",
    "footage-describe",
    "youtube-texts",
    "broll-plan",
    "broll-make",
    "broll-auto-plan",
    "broll-auto-find-checked",
    "broll-auto-pixabay",
    "broll-paid-approve",
    "thumbnail-make",
];

/// Long work with no video of its own: still in the Jobs list, so it has a Stop button.
const LISTED: &[&str] = &["week-batch", "week-batch-local", "browser-ensure", "voice-model-ensure", "backup-all", "restore-project", "planner-research", "planner-plan", "planner-outline"];

/// Commands that set a gate of a ONE Video "running" while they work.
const GATE_WORK: &[&str] = &[
    "write-script", "make-voice", "set-music", "make-music", "make-scenes", "simple-scenes", "refill-scene", "make-avatar",
    "avatar-layout", "build-video", "render-video",
];

/// Picture jobs take their own lane of the key (DECISIONS 206): a picture model has its own
/// quota, so a thumbnail waiting on a limited or used-up picture quota never holds the key that
/// the script and the research need. Two picture jobs on one key still go one at a time.
const PICTURE_JOBS: &[&str] = &["thumbnail-make"];

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Class {
    LocalHeavy,
    Render,
    /// The key in use: "<key name>@<owner>", owner "app" or an Identity id.
    Key(String),
    Free,
}

pub fn class_of(command: &str, key: Option<(&str, &str)>) -> Class {
    if LOCAL_HEAVY.contains(&command) {
        return Class::LocalHeavy;
    }
    if RENDER.contains(&command) {
        return Class::Render;
    }
    match key {
        Some((name, owner)) if PICTURE_JOBS.contains(&command) => Class::Key(format!("{name}@{owner} pictures")),
        Some((name, owner)) if KEY_JOBS.contains(&command) => Class::Key(format!("{name}@{owner}")),
        _ => Class::Free,
    }
}

#[derive(Clone, Debug)]
pub struct Info {
    pub command: String,
    pub identity: Option<String>,
    pub identity_name: Option<String>,
    pub project: Option<String>,
}

#[derive(Clone, Debug)]
struct Job {
    id: u64,
    info: Info,
    class: Class,
    running: bool,
    /// What it waits for, in words, while it waits (the Jobs list says it).
    waiting_for: Option<String>,
    /// Stop was pressed while it waited: it leaves the queue without running.
    cancelled: bool,
}

#[derive(Default)]
struct State {
    next: u64,
    jobs: Vec<Job>,
}

impl State {
    fn heavy_running(&self) -> usize {
        self.jobs.iter().filter(|j| j.running && j.class == Class::LocalHeavy).count()
    }
    fn key_busy(&self, k: &str) -> bool {
        self.jobs.iter().any(|j| j.running && j.class == Class::Key(k.to_string()))
    }
    /// The running job this one waits for, if any.
    fn blocker(&self, class: &Class, limit: usize) -> Option<&Job> {
        match class {
            Class::LocalHeavy if self.heavy_running() >= limit => {
                self.jobs.iter().find(|j| j.running && j.class == Class::LocalHeavy)
            }
            Class::Render => self.jobs.iter().find(|j| j.running && j.class == Class::Render),
            Class::Key(k) if self.key_busy(k) => self.jobs.iter().find(|j| j.running && j.class == *class),
            _ => None,
        }
    }
}

#[derive(Default)]
pub struct Jobs {
    state: Mutex<State>,
    changed: Condvar,
}

/// Held while a job runs; dropping it frees the slot and wakes the waiters.
pub struct Ticket<'a> {
    jobs: &'a Jobs,
    id: u64,
}

impl Ticket<'_> {
    pub fn id(&self) -> u64 {
        self.id
    }
}

impl Drop for Ticket<'_> {
    fn drop(&mut self) {
        let mut s = self.jobs.state.lock().unwrap_or_else(|e| e.into_inner());
        s.jobs.retain(|j| j.id != self.id);
        self.jobs.changed.notify_all();
    }
}

impl Jobs {
    /// Registers a job and blocks until it may run. `waiting` is called once
    /// with a sentence for the user when the job has to wait. None: Stop was
    /// pressed while it waited.
    pub fn start(&self, info: Info, class: Class, waiting: &mut dyn FnMut(String)) -> Option<Ticket<'_>> {
        self.start_with_limit(info, class, LOCAL_HEAVY_LIMIT, waiting)
    }

    fn start_with_limit(&self, info: Info, class: Class, limit: usize, waiting: &mut dyn FnMut(String)) -> Option<Ticket<'_>> {
        let mut s = self.state.lock().unwrap_or_else(|e| e.into_inner());
        s.next += 1;
        let id = s.next;
        s.jobs.push(Job { id, info, class: class.clone(), running: false, waiting_for: None, cancelled: false });
        let mut told = false;
        loop {
            if s.jobs.iter().any(|j| j.id == id && j.cancelled) {
                s.jobs.retain(|j| j.id != id);
                self.changed.notify_all();
                return None;
            }
            // first come, first served: an earlier waiter of the same kind goes first
            let earlier_waiting = s.jobs.iter().any(|j| j.id < id && !j.running && j.class == class && class != Class::Free);
            let blocked = match s.blocker(&class, limit) {
                None if !earlier_waiting => None,
                b => Some(b.map(waiting_text)),
            };
            let Some(msg) = blocked else { break };
            let text = msg.clone().unwrap_or_else(|| "Waiting for an earlier job of the same kind.".into());
            if let Some(j) = s.jobs.iter_mut().find(|j| j.id == id) {
                if j.waiting_for.as_deref() != Some(text.as_str()) {
                    j.waiting_for = Some(text);
                    self.changed.notify_all();
                }
            }
            if !told {
                told = true;
                drop(s);
                waiting(msg.unwrap_or_else(|| "Waiting for an earlier job of the same kind.".into()));
                s = self.state.lock().unwrap_or_else(|e| e.into_inner());
                continue;
            }
            s = self.changed.wait(s).unwrap_or_else(|e| e.into_inner());
        }
        if let Some(j) = s.jobs.iter_mut().find(|j| j.id == id) {
            j.running = true;
            j.waiting_for = None;
        }
        self.changed.notify_all();
        Some(Ticket { jobs: self, id })
    }

    /// Stop on a job that still waits its turn. True if it was waiting.
    pub fn cancel_waiting(&self, id: u64) -> bool {
        let mut s = self.state.lock().unwrap_or_else(|e| e.into_inner());
        let Some(j) = s.jobs.iter_mut().find(|j| j.id == id && !j.running) else { return false };
        j.cancelled = true;
        self.changed.notify_all();
        true
    }

    /// The ONE Videos a step really works on now (not a quick read): a gate
    /// left "running" in a video that is not here was interrupted.
    pub fn live_projects(&self) -> Vec<String> {
        let s = self.state.lock().unwrap_or_else(|e| e.into_inner());
        s.jobs.iter().filter(|j| GATE_WORK.contains(&j.info.command.as_str())).filter_map(|j| j.info.project.clone()).collect()
    }

    /// Running and waiting jobs, for the "Jobs" list in the top bar.
    pub fn list(&self) -> Value {
        let s = self.state.lock().unwrap_or_else(|e| e.into_inner());
        Value::Array(
            s.jobs
                .iter()
                .filter(|j| j.class != Class::Free || j.info.project.is_some() || LISTED.contains(&j.info.command.as_str()))
                .map(|j| {
                    json!({
                        "id": j.id,
                        "command": j.info.command,
                        "identity": j.info.identity,
                        "identityName": j.info.identity_name,
                        "project": j.info.project,
                        "state": if j.running { "running" } else { "waiting" },
                        "waitingFor": j.waiting_for,
                    })
                })
                .collect(),
        )
    }

    /// Identities with running or waiting work (their folder must not be renamed).
    /// The ONE Video folders a job works on or waits for (Delete a video refuses them).
    pub fn busy_projects(&self) -> Vec<String> {
        let s = self.state.lock().unwrap_or_else(|e| e.into_inner());
        s.jobs.iter().filter_map(|j| j.info.project.clone()).collect()
    }

    pub fn busy_identities(&self) -> HashSet<String> {
        let s = self.state.lock().unwrap_or_else(|e| e.into_inner());
        s.jobs.iter().filter_map(|j| j.info.identity.clone()).collect()
    }
}

fn waiting_text(j: &Job) -> String {
    let what = match j.info.command.as_str() {
        "render-video" => "the render",
        "build-video" | "check-video" | "visual-check" => "the video check",
        "avatar-layout" => "the avatar placement",
        "write-script" => "the script",
        "research-make" => "the research",
        "make-voice" => "the narration",
        "make-music" => "the music",
        "make-scenes" | "refill-scene" => "the scene plan",
        "make-avatar" => "the avatar clips",
        "segment-voice" | "segment-make" => "a CTA segment",
        "broll-plan" => "the B-roll plan",
        "broll-make" => "the B-roll clips",
        "broll-auto-plan" | "broll-auto-plan-rule" => "the B-roll plan",
        "broll-auto-find" | "broll-auto-find-checked" | "broll-auto-pixabay" => "the free B-roll",
        "broll-paid-approve" => "the paid B-roll clips",
        "thumbnail-make" => "the thumbnails",
        _ => "another job",
    };
    let video = j
        .info
        .project
        .as_deref()
        .and_then(|p| std::path::Path::new(p).file_name())
        .map(|n| format!(" of {}", n.to_string_lossy()))
        .unwrap_or_default();
    let who = j.info.identity_name.as_deref().map(|n| format!(" ({n})")).unwrap_or_default();
    match j.class {
        Class::LocalHeavy => format!("Waiting: {what}{video}{who} runs first. This computer does one at a time."),
        Class::Render => format!("Waiting: {what}{video}{who} runs first. One render at a time."),
        _ => format!("Waiting: {what}{video}{who} uses the same key. One key does one job at a time."),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;
    use std::time::Duration;

    fn info(cmd: &str, project: &str) -> Info {
        Info { command: cmd.into(), identity: Some("vox".into()), identity_name: Some("VoxFlow".into()), project: Some(project.into()) }
    }

    #[test]
    fn classes() {
        assert_eq!(class_of("render-video", None), Class::Render, "the render has its own lane (DECISIONS 209)");
        assert_eq!(class_of("build-video", None), Class::LocalHeavy);
        assert_eq!(class_of("brand-preview", None), Class::LocalHeavy, "the Brand preview renders stills");
        assert_eq!(class_of("motion-preview", None), Class::LocalHeavy, "the Motion preview renders a video");
        assert_eq!(class_of("write-script", Some(("gemini", "app"))), Class::Key("gemini@app".into()));
        assert_eq!(class_of("write-script", Some(("gemini", "vox"))), Class::Key("gemini@vox".into()));
        assert_eq!(class_of("list-voices", Some(("elevenlabs", "app"))), Class::Free);
        assert_eq!(class_of("test-llm", Some(("gemini", "app"))), Class::Free);
        assert_eq!(class_of("list-projects", None), Class::Free);
        assert_eq!(class_of("thumbnail-make", Some(("gemini", "app"))), Class::Key("gemini@app pictures".into()), "pictures have their own lane");
    }

    #[test]
    fn a_script_starts_while_a_thumbnail_waits_on_gemini() {
        // 2026-12-07: a thumbnail waiting minutes on a picture quota held the key, so the script and
        // the research waited behind it (DECISIONS 206)
        let jobs = Arc::new(Jobs::default());
        let thumb = jobs.start(info("thumbnail-make", "/p/A"), class_of("thumbnail-make", Some(("gemini", "app"))), &mut |_| {}).unwrap();
        let mut told = Vec::new();
        let script = jobs.start(info("write-script", "/p/A"), class_of("write-script", Some(("gemini", "app"))), &mut |m| told.push(m)).unwrap();
        assert!(told.is_empty(), "the script did not wait: {told:?}");
        drop(script);
        // a second picture job on the same key still waits for the first
        let j2 = jobs.clone();
        let waited = std::thread::spawn(move || {
            let mut msg = String::new();
            let _t = j2.start(info("thumbnail-make", "/p/C"), class_of("thumbnail-make", Some(("gemini", "app"))), &mut |m| msg = m);
            msg
        });
        std::thread::sleep(std::time::Duration::from_millis(200));
        drop(thumb);
        assert!(waited.join().unwrap().contains("same key"));
    }

    #[test]
    fn a_second_render_waits_but_a_script_does_not() {
        let jobs = Arc::new(Jobs::default());
        let first = jobs.start(info("render-video", "/p/A"), Class::LocalHeavy, &mut |_| {}).unwrap();
        // a key job runs next to the render
        let mut told = Vec::new();
        let script = jobs.start(info("write-script", "/p/C"), Class::Key("gemini@app".into()), &mut |m| told.push(m)).unwrap();
        assert!(told.is_empty());
        drop(script);

        let j2 = jobs.clone();
        let (tx, rx) = std::sync::mpsc::channel();
        let h = std::thread::spawn(move || {
            let mut msg = String::new();
            let _t = j2.start(info("render-video", "/p/B"), Class::LocalHeavy, &mut |m| msg = m);
            tx.send(msg).unwrap();
        });
        assert!(rx.recv_timeout(Duration::from_millis(200)).is_err(), "the second render waits");
        assert_eq!(jobs.list().as_array().unwrap().len(), 2);
        drop(first);
        let msg = rx.recv_timeout(Duration::from_secs(5)).unwrap();
        assert!(msg.contains("the render of A (VoxFlow) runs first"), "{msg}");
        h.join().unwrap();
        assert_eq!(jobs.list().as_array().unwrap().len(), 0);
    }

    #[test]
    fn one_key_one_job_but_two_keys_run_together() {
        let jobs = Arc::new(Jobs::default());
        let a = jobs.start(info("make-voice", "/p/A"), Class::Key("elevenlabs@app".into()), &mut |_| {}).unwrap();
        let mut told = false;
        let own = jobs.start(info("make-voice", "/p/B"), Class::Key("elevenlabs@vox".into()), &mut |_| told = true).unwrap();
        assert!(!told, "an Identity with its own key does not wait");
        drop(own);
        let j2 = jobs.clone();
        let (tx, rx) = std::sync::mpsc::channel();
        let h = std::thread::spawn(move || {
            let mut msg = String::new();
            let _t = j2.start(info("make-music", "/p/C"), Class::Key("elevenlabs@app".into()), &mut |m| msg = m);
            tx.send(msg).unwrap();
        });
        assert!(rx.recv_timeout(Duration::from_millis(200)).is_err(), "same key waits");
        drop(a);
        assert!(rx.recv_timeout(Duration::from_secs(5)).unwrap().contains("same key"));
        h.join().unwrap();
    }

    #[test]
    fn busy_identities_are_known() {
        let jobs = Jobs::default();
        let t = jobs.start(info("render-video", "/p/A"), Class::LocalHeavy, &mut |_| {}).unwrap();
        assert_eq!(jobs.live_projects(), vec!["/p/A".to_string()]);
        assert!(jobs.busy_identities().contains("vox"));
        drop(t);
        assert!(jobs.busy_identities().is_empty());
        assert!(jobs.live_projects().is_empty());
    }

    #[test]
    fn a_waiting_job_can_be_stopped() {
        let jobs = Arc::new(Jobs::default());
        let first = jobs.start(info("render-video", "/p/A"), Class::LocalHeavy, &mut |_| {}).unwrap();
        let j2 = jobs.clone();
        let (tx, rx) = std::sync::mpsc::channel();
        let h = std::thread::spawn(move || {
            let t = j2.start(info("render-video", "/p/B"), Class::LocalHeavy, &mut |_| {});
            tx.send(t.is_none()).unwrap();
        });
        std::thread::sleep(Duration::from_millis(200));
        let waiting = jobs.list().as_array().unwrap().iter().find(|j| j["state"] == "waiting").unwrap()["id"].as_u64().unwrap();
        assert!(jobs.cancel_waiting(waiting));
        assert!(rx.recv_timeout(Duration::from_secs(5)).unwrap(), "the stopped job never runs");
        h.join().unwrap();
        assert!(!jobs.cancel_waiting(first.id()), "a running job is stopped through its run, not here");
        assert_eq!(jobs.list().as_array().unwrap().len(), 1);
    }

    #[test]
    fn a_preview_builds_while_another_video_renders() {
        // DECISIONS 209: one video renders, the next one's preview is built meanwhile
        let jobs = Arc::new(Jobs::default());
        let render = jobs.start(info("render-video", "/p/A"), class_of("render-video", None), &mut |_| {}).unwrap();
        let mut waited = false;
        let build = jobs.start(info("build-video", "/p/B"), class_of("build-video", None), &mut |_| waited = true);
        assert!(build.is_some());
        assert!(!waited, "the build did not wait for the render");
        // a second render waits, and the list says what for
        let j3 = jobs.clone();
        let h = std::thread::spawn(move || {
            let _t = j3.start(info("render-video", "/p/C"), Class::Render, &mut |_| {});
        });
        std::thread::sleep(Duration::from_millis(150));
        let list = jobs.list();
        let waiting = list.as_array().unwrap().iter().find(|j| j["project"] == "/p/C").cloned().unwrap();
        assert_eq!(waiting["state"], "waiting");
        assert!(waiting["waitingFor"].as_str().unwrap().contains("One render at a time"), "{waiting}");
        drop(build);
        drop(render);
        h.join().unwrap();
    }
}
