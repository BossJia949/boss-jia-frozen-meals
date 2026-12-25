(function () {
  // 過年冷凍包優惠（大包裝）。設定全部讀 HTML 上的 data-*：
  // 換年度、換品項、換價格、關閉某個出貨區間，都只要改 index.html 那一塊，不用動這支程式。
  //
  // 跟 #combo／#secret 不一樣的地方：
  //   ① 客人要先選「出貨日期」（四選一、先選先贏，滿了的區間會被關掉），沒選就不能加入購物車。
  //      選的結果寫進訂單：「出貨日期：1/15–1/21 區間」（靠 js/cart.js 的訂單附註）。
  //   ② 三個分區（A／B／C），每區都能切換「任選 3 包／任選 5 包」兩種方案。
  //   ③ 另有一區單品（其他熱門必點），照平常的價格賣。
  var sec = document.getElementById("newyear");
  if (!sec) return;

  var C = window.BossJiaCampaign;
  var Cart = window.BossJiaCart;
  var TAG = "newyear";

  // 共用零件沒載入就整塊拿掉 —— 失敗方向永遠是「看不到」，不是「看得到但壞掉」
  if (!C || !Cart) { sec.remove(); return; }

  // 上架前先看長什麼樣用的。會標明是預覽，免得自己看到忘了它其實還沒開賣。
  var PREVIEW = /[?&]preview=newyear(&|$)/.test(location.search);
  var g = C.read(sec);

  // ── 四個條件同時成立才看得到，缺一個就整塊移除 ──
  //   ① data-live="on"  人工開關，預設 off。沒人點頭，日期到了也不會上架
  //   ② 起訖日兩個都填齊。只填一個 = 設定沒寫完 = 不顯示
  //   ③ 今天在起訖日之間（含當天）。過期自動下架，不用回來處理
  //   ④ 至少有一個分區或單品。品項還沒填就把開關撥到 on，也不會秀出一個空的訂購區
  var hasItems = !!sec.querySelector(".ny-zone, .ny-item");
  if (!(g.live && g.inRange && hasItems) && !PREVIEW) {
    sec.remove();
    return;
  }
  sec.hidden = false;

  var datesEl = document.getElementById("newyear-dates");
  if (datesEl) {
    var draft = !g.live || !g.inRange;
    datesEl.textContent = draft
      ? "👁 預覽模式．客人看不到　‧　" + (!g.live ? "草稿（data-live 還不是 on）" : "不在檔期內") + "：" + g.range
      : "訂購期間 " + g.range + "　‧　額滿提早截止";
    datesEl.classList.toggle("is-preview", draft);
  }

  // ───────────── 出貨日期（先選先贏）─────────────
  var shipBox = sec.querySelector(".ship-pick");
  var warnEl = document.getElementById("ny-warn");
  var shipOpts = [].slice.call(sec.querySelectorAll(".ship-opt"));

  // 滿單的區間：data-closed="true" → 停用，旁邊標「已額滿」
  shipOpts.forEach(function (opt) {
    var closed = opt.dataset.closed === "true";
    opt.querySelector("input").disabled = closed;
    opt.classList.toggle("is-closed", closed);
    var full = opt.querySelector(".ship-full");
    if (full) full.hidden = !closed;
  });

  var allFull = shipOpts.length > 0 && shipOpts.every(function (o) { return o.dataset.closed === "true"; });
  if (allFull && warnEl) {
    warnEl.textContent = "目前所有出貨區間都已額滿，暫停訂購。";
    warnEl.hidden = false;
  }

  function chosen() {
    for (var i = 0; i < shipOpts.length; i++) {
      var inp = shipOpts[i].querySelector("input");
      if (inp.checked && !inp.disabled) return inp;
    }
    return null;
  }

  /** 加入購物車之前一定要過這關。沒選出貨日期就擋下來、捲到選擇器、顯示提醒。 */
  function requireShip() {
    var c = chosen();
    if (!c) {
      if (warnEl) {
        if (!allFull) warnEl.textContent = "請先選一個出貨日期，才能加入購物車。";
        warnEl.hidden = false;
      }
      if (shipBox) shipBox.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    // 加入時再寫一次：萬一 change 事件沒觸發，訂單上也一定有出貨日期
    Cart.setNote(TAG, "出貨日期", c.value);
    return true;
  }

  sec.addEventListener("change", function (e) {
    var t = e.target;
    if (t.name !== "ny-ship") return;
    shipOpts.forEach(function (o) {
      o.classList.toggle("is-picked", o.querySelector("input").checked);
    });
    if (warnEl && !allFull) warnEl.hidden = true;
    Cart.setNote(TAG, "出貨日期", t.value);
  });

  // ───────────── 分區（任選 3 包／5 包）─────────────
  function stepBtn(step, label, aria) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "combo-step";
    b.setAttribute("data-step", String(step));
    b.setAttribute("aria-label", aria);
    b.textContent = label;
    return b;
  }

  /** 把 <li class="combo-opt" data-name="…" data-note="…"></li> 補成帶 −／＋ 的選項。
   *  HTML 只留品名，每區就不用重複寫一大串一模一樣的按鈕。 */
  function fillOpts(root) {
    [].slice.call(root.querySelectorAll(".combo-opt")).forEach(function (li) {
      var name = li.dataset.name;
      li.textContent = "";

      var nm = document.createElement("span");
      nm.className = "combo-opt-name";
      nm.appendChild(document.createTextNode(name));
      if (li.dataset.note) {
        var em = document.createElement("em");
        em.className = "combo-opt-note";
        em.textContent = li.dataset.note;
        nm.appendChild(em);
      }

      var steps = document.createElement("span");
      steps.className = "combo-steps";
      var qty = document.createElement("span");
      qty.className = "combo-qty";
      qty.setAttribute("data-qty", "");
      qty.textContent = "0";
      steps.appendChild(stepBtn(-1, "−", name + " 減一包"));
      steps.appendChild(qty);
      steps.appendChild(stepBtn(1, "＋", name + " 加一包"));

      li.appendChild(nm);
      li.appendChild(steps);
    });
  }

  var zones = [].slice.call(sec.querySelectorAll(".ny-zone"));
  zones.forEach(function (zone) {
    fillOpts(zone);

    var tiers = [].slice.call(zone.querySelectorAll(".ny-tier-opt input"));
    // 畫面上的價格字樣全由 data-* 組出來，價格只寫一份，不會出現兩個對不起來的數字
    tiers.forEach(function (t) {
      t.closest(".ny-tier-opt").querySelector(".ny-tier-text").textContent =
        "任選 " + t.value + " 包　$" + t.dataset.price;
    });
    zone.querySelector(".ny-zone-desc").textContent =
      zone.dataset.unitName + " $" + zone.dataset.unitPrice + "　‧　" +
      tiers.map(function (t) { return "任選 " + t.value + " 包 $" + t.dataset.price; }).join("　‧　");

    function tier() {
      for (var i = 0; i < tiers.length; i++) {
        if (tiers[i].checked) return { size: Number(tiers[i].value), price: Number(tiers[i].dataset.price) };
      }
      return { size: Number(tiers[0].value), price: Number(tiers[0].dataset.price) };   // 保險
    }
    function paintTiers() {
      tiers.forEach(function (t) {
        t.closest(".ny-tier-opt").classList.toggle("is-picked", t.checked);
      });
    }
    paintTiers();

    var api = C.picker(zone, {
      size: function () { return tier().size; },
      readyText: function () { return "NT$" + tier().price; },
      countEl: zone.querySelector(".combo-count"),
      addBtn: zone.querySelector(".ny-zone-add"),
      beforeAdd: requireShip,    // 沒選出貨日期 → 不加入，而且保留客人選好的
      onAdd: function (variant) {
        var t = tier();
        Cart.add(zone.dataset.name + "任選" + t.size + "包", variant, t.price, TAG);
      },
    });

    zone.addEventListener("change", function (e) {
      if (!e.target.matches(".ny-tier-opt input")) return;
      paintTiers();
      // 從 5 包改選 3 包、而且已經選超過 3 包 → 清掉重選；沒超過就保留客人選的
      if (api.total() > tier().size) api.reset(); else api.render();
    });
  });

  // 寬螢幕直接全部展開；手機預設收起來，不然整塊會長到把平常的菜單推到好幾個螢幕之後
  if (window.matchMedia && window.matchMedia("(min-width: 760px)").matches) {
    zones.forEach(function (z) { z.open = true; });
  }

  // ───────────── 單品（其他熱門必點）─────────────
  function flash(btn) {
    var label = btn.dataset.label || btn.textContent;
    btn.dataset.label = label;
    btn.textContent = "✓ 已加入購物車";
    setTimeout(function () { btn.textContent = label; }, 2500);
  }

  sec.addEventListener("click", function (e) {
    var btn = e.target.closest(".ny-add");
    if (!btn) return;
    if (!requireShip()) return;
    var row = btn.closest(".ny-item");
    var parts = row.querySelector(".item-variant").value.split("|");   // 例：「單包|280」
    var optEl = row.querySelector(".item-option");                      // 麻油雞的米酒做法
    var variant = optEl ? parts[0] + "・" + optEl.value : parts[0];
    Cart.add(row.dataset.name, variant, Number(parts[1]), TAG);
    flash(btn);
  });
})();
