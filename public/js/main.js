document.addEventListener('DOMContentLoaded', function () {
  var flash = document.querySelector('.flash');
  if (flash) {
    setTimeout(function () {
      flash.style.opacity = '0';
      flash.style.transition = 'opacity 0.3s';
      setTimeout(function () { flash.remove(); }, 300);
    }, 4000);
  }

  // 强制移除可能被注入的 Live2D 网页宠物
  (function removeLive2DWidget() {
    var selectors = [
      '#live2d-widget',
      '#waifu',
      '#waifu-tool',
      '#waifu-toggle',
      '.live2d-widget-container',
      '.waifu',
      '.waifu-tips'
    ];

    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (node) {
        if (node && node.parentNode) {
          node.parentNode.removeChild(node);
        }
      });
    });

    document.querySelectorAll('script[src]').forEach(function (s) {
      var src = (s.getAttribute('src') || '').toLowerCase();
      if (src.includes('live2d') || src.includes('waifu') || src.includes('stevenjoezhang')) {
        s.remove();
      }
    });
  })();

  // 首页：全网搜索（必应，站内嵌展示）
  var webBtn = document.getElementById('home-search-web');
  var queryInput = document.getElementById('home-search-query');
  if (webBtn && queryInput) {
    webBtn.addEventListener('click', function () {
      var q = (queryInput.value || '').trim();
      if (!q) {
        queryInput.focus();
        return;
      }
      window.location.href = '/search/web?q=' + encodeURIComponent(q);
    });
  }
});
