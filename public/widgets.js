/**
 * NKHOI SHOP — DRAG & DROP DASHBOARD WIDGETS ENGINE (widgets.js)
 * Lightweight Native HTML5 Drag & Drop Manager for Admin & Customer Panels
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'nkhoi_widget_order_v1';

  function initDraggableWidgets(containerSelector) {
    var container = document.querySelector(containerSelector);
    if (!container) return;

    var widgets = container.querySelectorAll('.draggable-widget');
    var draggedItem = null;

    // Restore saved order
    restoreOrder(container);

    widgets.forEach(function (widget) {
      widget.setAttribute('draggable', 'true');

      widget.addEventListener('dragstart', function (e) {
        draggedItem = widget;
        widget.classList.add('widget-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', widget.getAttribute('data-widget-id') || '');
      });

      widget.addEventListener('dragend', function () {
        widget.classList.remove('widget-dragging');
        widgets.forEach(function (w) { w.classList.remove('widget-drag-over'); });
        draggedItem = null;
        saveOrder(container);
      });

      widget.addEventListener('dragover', function (e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (draggedItem && draggedItem !== widget) {
          widget.classList.add('widget-drag-over');
        }
      });

      widget.addEventListener('dragleave', function () {
        widget.classList.remove('widget-drag-over');
      });

      widget.addEventListener('drop', function (e) {
        e.preventDefault();
        widget.classList.remove('widget-drag-over');
        if (draggedItem && draggedItem !== widget) {
          var allWidgets = Array.from(container.querySelectorAll('.draggable-widget'));
          var draggedIdx = allWidgets.indexOf(draggedItem);
          var targetIdx = allWidgets.indexOf(widget);

          if (draggedIdx < targetIdx) {
            container.insertBefore(draggedItem, widget.nextSibling);
          } else {
            container.insertBefore(draggedItem, widget);
          }
          saveOrder(container);
        }
      });
    });
  }

  function saveOrder(container) {
    try {
      var widgets = container.querySelectorAll('.draggable-widget');
      var order = Array.from(widgets).map(function (w) {
        return w.getAttribute('data-widget-id');
      }).filter(Boolean);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
    } catch (e) {}
  }

  function restoreOrder(container) {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      var order = JSON.parse(saved);
      if (!Array.isArray(order) || !order.length) return;

      var currentWidgets = {};
      container.querySelectorAll('.draggable-widget').forEach(function (w) {
        var id = w.getAttribute('data-widget-id');
        if (id) currentWidgets[id] = w;
      });

      order.forEach(function (id) {
        if (currentWidgets[id]) {
          container.appendChild(currentWidgets[id]);
        }
      });
    } catch (e) {}
  }

  function resetWidgetOrder(containerSelector) {
    try {
      localStorage.removeItem(STORAGE_KEY);
      var container = document.querySelector(containerSelector);
      if (container) {
        // Simple reload or re-render
        window.dispatchEvent(new CustomEvent('nkhoi:widgets-reset'));
      }
    } catch (e) {}
  }

  window.NKhoiWidgets = {
    init: initDraggableWidgets,
    reset: resetWidgetOrder
  };
})();
