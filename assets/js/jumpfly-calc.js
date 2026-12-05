// Cost calculator on the JumpFly project page.
// Monthly = (callers + CRM-only users) x CRM rate + callers x dialer rate.
(function () {
  const root = document.getElementById("jf-calc");
  if (!root) return;

  const CRM = {
    standard: { name: "Standard", monthly: 20, annual: 14 },
    professional: { name: "Professional", monthly: 35, annual: 23 },
    enterprise: { name: "Enterprise", monthly: 50, annual: 40 },
  };
  const DIALER = { 35: "Basic", 200: "Ultimate" };
  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const count = (el) => {
    const v = Math.floor(Number(el.value));
    return Number.isFinite(v) ? Math.min(Math.max(v, 0), 500) : 0;
  };

  function update() {
    const callers = count($("jc-callers"));
    const crmOnly = count($("jc-crm"));
    const ed = CRM[$("jc-edition").value];
    const crmRate = ed[$("jc-billing").value];
    const dialRate = Number($("jc-dialer").value);
    const seats = callers + crmOnly;
    const crmCost = seats * crmRate;
    const dialCost = callers * dialRate;
    const total = crmCost + dialCost;

    $("jc-total").textContent = money(total);
    $("jc-crm-label").textContent = `Zoho CRM ${ed.name} · ${seats} user${seats === 1 ? "" : "s"} × $${crmRate}`;
    $("jc-crm-cost").textContent = money(crmCost);
    $("jc-dial-label").textContent = `Parallel Dialer ${DIALER[dialRate]} · ${callers} caller${callers === 1 ? "" : "s"} × $${dialRate}`;
    $("jc-dial-cost").textContent = money(dialCost);
    $("jc-per").textContent = callers ? money(total / callers) : "–";
    $("jc-year").textContent = money(total * 12);
  }

  root.addEventListener("input", update);
  root.addEventListener("change", update);
  update();
})();
