export const DEMO_BUNDLES: Record<string, string> = {

  'revenue-dashboard': `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0f1117;color:#e2e8f0;padding:24px;min-height:100vh}
  h1{font-size:18px;font-weight:600;margin-bottom:4px}
  .sub{font-size:12px;color:#64748b;margin-bottom:24px}
  .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:28px}
  .card{background:#1a1d2e;border:1px solid #2d3148;border-radius:10px;padding:18px}
  .card-label{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.6px;margin-bottom:8px}
  .card-value{font-size:28px;font-weight:700;letter-spacing:-0.5px}
  .card-delta{font-size:12px;margin-top:4px}
  .up{color:#22c55e} .down{color:#ef4444}
  .chart-wrap{background:#1a1d2e;border:1px solid #2d3148;border-radius:10px;padding:20px}
  .chart-title{font-size:13px;font-weight:600;margin-bottom:16px;color:#94a3b8}
  .bars{display:flex;align-items:flex-end;gap:10px;height:120px}
  .bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px}
  .bar{width:100%;border-radius:4px 4px 0 0;background:linear-gradient(180deg,#6366f1,#4f46e5);min-height:4px}
  .bar-label{font-size:10px;color:#475569}
  .bar-val{font-size:10px;color:#94a3b8}
</style>
</head>
<body>
<h1>Revenue Dashboard</h1>
<p class="sub">Fiscal year 2026 · Updated daily</p>
<div class="cards">
  <div class="card">
    <div class="card-label">Total Revenue</div>
    <div class="card-value">$4.2M</div>
    <div class="card-delta up">↑ 18% vs last year</div>
  </div>
  <div class="card">
    <div class="card-label">Active Clients</div>
    <div class="card-value">138</div>
    <div class="card-delta up">↑ 12 this quarter</div>
  </div>
  <div class="card">
    <div class="card-label">Avg Contract</div>
    <div class="card-value">$30K</div>
    <div class="card-delta down">↓ 3% vs target</div>
  </div>
</div>
<div class="chart-wrap">
  <div class="chart-title">Monthly revenue (USD)</div>
  <div class="bars">
    <div class="bar-col"><div class="bar-val">280K</div><div class="bar" style="height:67%"></div><div class="bar-label">Jul</div></div>
    <div class="bar-col"><div class="bar-val">310K</div><div class="bar" style="height:74%"></div><div class="bar-label">Aug</div></div>
    <div class="bar-col"><div class="bar-val">295K</div><div class="bar" style="height:70%"></div><div class="bar-label">Sep</div></div>
    <div class="bar-col"><div class="bar-val">340K</div><div class="bar" style="height:81%"></div><div class="bar-label">Oct</div></div>
    <div class="bar-col"><div class="bar-val">390K</div><div class="bar" style="height:93%"></div><div class="bar-label">Nov</div></div>
    <div class="bar-col"><div class="bar-val">420K</div><div class="bar" style="height:100%;background:linear-gradient(180deg,#a78bfa,#6366f1)"></div><div class="bar-label">Dec</div></div>
  </div>
</div>
</body>
</html>`,

  'q4-overview': `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0f1117;color:#e2e8f0;padding:24px;min-height:100vh}
  h1{font-size:18px;font-weight:600;margin-bottom:4px}
  .sub{font-size:12px;color:#64748b;margin-bottom:24px}
  table{width:100%;border-collapse:collapse;background:#1a1d2e;border:1px solid #2d3148;border-radius:10px;overflow:hidden}
  th{text-align:left;padding:12px 16px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:#64748b;border-bottom:1px solid #2d3148;font-weight:500}
  td{padding:12px 16px;font-size:13px;border-bottom:1px solid #1e2235}
  tr:last-child td{border-bottom:none}
  tr:hover td{background:#1e2235}
  .badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:500}
  .on-track{background:#14532d;color:#4ade80}
  .at-risk{background:#7c2d12;color:#fb923c}
  .complete{background:#1e3a5f;color:#60a5fa}
  .num{font-variant-numeric:tabular-nums;text-align:right}
</style>
</head>
<body>
<h1>Q4 2026 Overview</h1>
<p class="sub">October – December · All programmes</p>
<table>
  <thead>
    <tr>
      <th>Programme</th>
      <th>Lead</th>
      <th class="num">Budget</th>
      <th class="num">Spent</th>
      <th>Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Climate Finance Research</td><td>M. Osei</td>
      <td class="num">$120,000</td><td class="num">$98,400</td>
      <td><span class="badge on-track">On track</span></td>
    </tr>
    <tr>
      <td>Ag Market Systems</td><td>R. Patel</td>
      <td class="num">$85,000</td><td class="num">$91,200</td>
      <td><span class="badge at-risk">At risk</span></td>
    </tr>
    <tr>
      <td>Digital Public Goods</td><td>S. Kimani</td>
      <td class="num">$200,000</td><td class="num">$200,000</td>
      <td><span class="badge complete">Complete</span></td>
    </tr>
    <tr>
      <td>WASH Advisory</td><td>T. Anderson</td>
      <td class="num">$60,000</td><td class="num">$41,000</td>
      <td><span class="badge on-track">On track</span></td>
    </tr>
    <tr>
      <td>Nutrition Policy</td><td>A. Mensah</td>
      <td class="num">$95,000</td><td class="num">$88,700</td>
      <td><span class="badge on-track">On track</span></td>
    </tr>
  </tbody>
</table>
</body>
</html>`,

  'product-landing': `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0f1117;color:#e2e8f0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}
  .wrap{max-width:580px;text-align:center}
  .eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#6366f1;font-weight:600;margin-bottom:16px}
  h1{font-size:40px;font-weight:800;line-height:1.1;letter-spacing:-1px;margin-bottom:16px;background:linear-gradient(135deg,#e2e8f0 0%,#94a3b8 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
  .lead{font-size:16px;color:#64748b;line-height:1.6;margin-bottom:32px;max-width:420px;margin-left:auto;margin-right:auto}
  .ctas{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:48px}
  .btn-primary{background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;border:none;cursor:pointer}
  .btn-secondary{background:transparent;color:#94a3b8;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:500;border:1px solid #2d3148;text-decoration:none;cursor:pointer}
  .features{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;text-align:left}
  .feat{background:#1a1d2e;border:1px solid #2d3148;border-radius:10px;padding:16px}
  .feat-icon{font-size:20px;margin-bottom:8px}
  .feat-title{font-size:13px;font-weight:600;margin-bottom:4px}
  .feat-desc{font-size:12px;color:#64748b;line-height:1.5}
</style>
</head>
<body>
<div class="wrap">
  <div class="eyebrow">Hermes AI CMS</div>
  <h1>AI-generated pages, delivered safely</h1>
  <p class="lead">Create, version, and embed AI-written dashboards and landing pages — with built-in safety checks and strict sandboxing.</p>
  <div class="ctas">
    <button class="btn-primary">Get started</button>
    <button class="btn-secondary">View docs</button>
  </div>
  <div class="features">
    <div class="feat">
      <div class="feat-icon">🔒</div>
      <div class="feat-title">Sandboxed iframes</div>
      <div class="feat-desc">Every page runs in a separate origin with strict CSP. Generated code stays isolated.</div>
    </div>
    <div class="feat">
      <div class="feat-icon">📦</div>
      <div class="feat-title">Immutable versions</div>
      <div class="feat-desc">Content is content-hashed and stored immutably. Roll back instantly.</div>
    </div>
    <div class="feat">
      <div class="feat-icon">🤖</div>
      <div class="feat-title">MCP-native</div>
      <div class="feat-desc">Claude uploads versions directly via the MCP protocol. No copy-paste needed.</div>
    </div>
  </div>
</div>
</body>
</html>`,

};
