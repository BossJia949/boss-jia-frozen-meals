(function () {
  // 商品分類的收合。HTML 裡每個 <details class="cat-block"> 都帶 open ——
  // 這支程式沒跑到的話，就是整份攤開，跟改版前一樣，照樣能訂購。
  var blocks = [].slice.call(document.querySelectorAll(".cat-block"));
  if (!blocks.length) return;

  // 標題旁的「N 款」用數的，不寫死（meta 裡寫死的「35款」才剛咬過一次）
  blocks.forEach(function (b) {
    var el = b.querySelector(".cat-count");
    if (el) el.textContent = b.querySelectorAll(".menu-item").length + " 款";
  });

  // 手機預設全部收起來：整份菜單攤開有 7600px，要滑將近 10 個螢幕才到結帳。
  // 斷點跟 style.css 的手機版一致（600px）。桌機與平板維持攤開。
  var phone = window.matchMedia && window.matchMedia("(max-width: 600px)").matches;
  if (phone) blocks.forEach(function (b) { b.open = false; });

  /** 收起來的分類，錨點跳過去只會看到一條標題列；要先把它打開。 */
  function openTarget(id) {
    var t = id && document.getElementById(id);
    if (t && t.classList && t.classList.contains("cat-block")) t.open = true;
  }
  openTarget(location.hash.slice(1));
  window.addEventListener("hashchange", function () { openTarget(location.hash.slice(1)); });

  // 一進頁面網址就帶分類（例如 bossjia.net/#cat-4）：瀏覽器會先照原本很長的頁面跳到錨點，
  // 接著上面的分類被我收起來，頁面變短，位置就偏了。收完之後再校正一次。
  (function () {
    var t = location.hash && document.getElementById(location.hash.slice(1));
    if (!t || !t.classList || !t.classList.contains("cat-block")) return;
    try { t.scrollIntoView({ behavior: "instant", block: "start" }); } catch (e) { /* 舊瀏覽器就算了，頂多偏一點 */ }
  })();

  // 上面那排分類照片：網址的 # 已經是同一個時 hashchange 不會觸發（例如連點兩次同一張），
  // 所以直接聽點擊。這個監聽先於瀏覽器的跳轉，打開之後再捲過去，位置才對。
  [].slice.call(document.querySelectorAll('.cat-nav-item[href^="#cat-"]')).forEach(function (a) {
    a.addEventListener("click", function () { openTarget(a.getAttribute("href").slice(1)); });
  });
})();
