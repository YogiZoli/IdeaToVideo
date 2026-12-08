//! DeepSeek first (Zoltan, 2026-12-08, DECISIONS 211): once a DeepSeek key is saved, DeepSeek
//! writes every text of every Identity (the script, the scene plan, the research, the titles),
//! Gemini comes right after it in the chain. Done once, when the App settings have no chain
//! order yet (`llm.order`); after that the user's own choices in Settings stand.
use serde_json::{json, Value};

use crate::keys::AI_NAMES;

pub const MODEL: &str = "deepseek-chat";

/// True when the switch has not been made yet.
pub fn wanted(app_cfg: &Value) -> bool {
    app_cfg.get("llm").map_or(false, |l| l.get("order").is_none())
}

/// One AI setting (the App's or an Identity's): every step to DeepSeek.
pub fn to_deepseek(llm: &mut Value) {
    let Some(obj) = llm.as_object_mut() else { return };
    obj.insert("provider".into(), json!("deepseek"));
    obj.insert("model".into(), json!(MODEL));
    obj.insert("effort".into(), Value::Null);
    if let Some(steps) = obj.get_mut("steps").and_then(Value::as_object_mut) {
        for s in steps.values_mut() {
            *s = json!({ "provider": "deepseek", "model": MODEL, "effort": null });
        }
    }
}

/// The App settings: DeepSeek everywhere, and the suggested chain order (Gemini second).
pub fn apply_app(app_cfg: &mut Value) {
    if let Some(llm) = app_cfg.get_mut("llm") {
        to_deepseek(llm);
        llm["order"] = json!(AI_NAMES);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_step_of_every_identity_goes_to_deepseek_once() {
        let mut app = json!({ "schema": 2, "llm": { "provider": "claude", "model": "claude-opus-5-5", "effort": "medium", "perStep": true,
            "steps": { "script": { "provider": "claude", "model": "claude-opus-5-5", "effort": "high" }, "scenes": { "provider": "gemini", "model": "gemini-3.5-flash", "effort": null } } } });
        assert!(wanted(&app));
        apply_app(&mut app);
        assert!(!wanted(&app), "only once");
        assert_eq!(app["llm"]["provider"], "deepseek");
        assert_eq!(app["llm"]["steps"]["script"]["model"], MODEL);
        assert_eq!(app["llm"]["steps"]["scenes"]["provider"], "deepseek");
        assert_eq!(app["llm"]["perStep"], true);
        assert_eq!(app["llm"]["order"][0], "deepseek");
        assert_eq!(app["llm"]["order"][1], "gemini");
        let mut ident = json!({ "provider": "gemini", "model": "gemini-3.5-flash", "effort": "low" });
        to_deepseek(&mut ident);
        assert_eq!(ident, json!({ "provider": "deepseek", "model": MODEL, "effort": null }));
        assert!(!wanted(&json!({ "schema": 2 })), "no AI settings, nothing to switch");
    }
}
