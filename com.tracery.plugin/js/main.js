* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: sans-serif;
  font-size: 12px;
  background: #1a1a1a;
  color: #cccccc;
  padding: 10px;
}

.section-title {
  font-size: 11px;
  font-weight: bold;
  text-transform: uppercase;
  color: #888;
  border-bottom: 1px solid #333;
  margin: 12px 0 6px;
  padding-bottom: 3px;
  letter-spacing: 0.5px;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  gap: 8px;
}

.row label { flex: 1; color: #bbb; }
.val { color: #fff; min-width: 24px; text-align: right; }

input[type="range"] { flex: 1; max-width: 120px; accent-color: #5b8af5; }
input[type="color"] { width: 36px; height: 22px; border: none; background: none; cursor: pointer; }
input[type="checkbox"] { width: 16px; height: 16px; accent-color: #5b8af5; }
input[type="number"] { width: 60px; background: #2a2a2a; border: 1px solid #444; color: #fff; padding: 2px 4px; border-radius: 3px; }

select {
  background: #2a2a2a;
  border: 1px solid #444;
  color: #fff;
  padding: 2px 4px;
  border-radius: 3px;
  width: 120px;
}

.btn-primary {
  width: 100%;
  margin-top: 14px;
  padding: 9px;
  background: #5b8af5;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
}
.btn-primary:hover { background: #4a7ae0; }

.btn-secondary {
  width: 100%;
  margin-top: 6px;
  padding: 7px;
  background: #2a2a2a;
  color: #aaa;
  border: 1px solid #444;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
}
.btn-secondary:hover { background: #333; }

.status {
  margin-top: 10px;
  font-size: 11px;
  color: #5b8af5;
  min-height: 16px;
  text-align: center;
}