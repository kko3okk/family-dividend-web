# 封存的選股實驗（2026-12-23）

一次性的回測和診斷程式，結論已寫進 `RULES.md`、`RESEARCH.md`，結果檔仍在 `sim/`。
搬到這裡只是讓根目錄和 Actions 清單好找東西，程式沒有改。

要重跑：在 repo 根目錄執行 `python3 research/archive/<檔名>.py`（程式用相對於根目錄的路徑讀 `data/`）。
要放回 Actions：把 `workflows/<檔名>.yml` 搬回 `.github/workflows/`，並把裡面的程式路徑改成 `research/archive/<檔名>.py`。
