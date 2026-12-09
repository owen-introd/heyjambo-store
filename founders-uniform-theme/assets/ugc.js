(function () {
  'use strict';

  function qs(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function qsa(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function updateTile(tile, photo) {
    var media = qs('.ugc-item__media', tile);
    var image = qs('.ugc-photo', tile);
    var placeholder = qs('.ugc-placeholder', tile);
    var caption = qs('.ugc-caption', tile);

    if (!media) return;

    if (!image) {
      image = document.createElement('img');
      image.className = 'ugc-photo';
      image.loading = 'lazy';
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.replaceChild(image, placeholder);
      } else {
        media.appendChild(image);
      }
    }

    image.src = photo.url;
    image.alt = photo.caption || 'Founders Uniform community photo';

    if (caption) caption.textContent = photo.caption || 'Founders Uniform in the wild';
    tile.href = photo.instagram_url || photo.permalink || 'https://instagram.com';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var grid = qs('#ugc-grid');
    if (!grid) return;

    var enabled = String(grid.dataset.apiEnabled) === 'true';
    var hashtag = grid.dataset.hashtag || 'FoundersUniform';
    if (!enabled) return;

    fetch('/a/ugc?hashtag=' + encodeURIComponent(hashtag) + '&limit=6')
      .then(function (response) {
        if (!response.ok) throw new Error('UGC request failed');
        return response.json();
      })
      .then(function (payload) {
        var photos = payload && payload.photos ? payload.photos : [];
        if (!photos.length) return;

        qsa('[data-ugc-static]', grid).forEach(function (tile, index) {
          if (!photos[index]) return;
          updateTile(tile, photos[index]);
        });
      })
      .catch(function () {
        // Static fallbacks stay in place.
      });
  });
}());
