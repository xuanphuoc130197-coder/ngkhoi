/**
 * NKHOI SHOP — LIGHTWEIGHT CANVAS CHARTS ENGINE (charts.js)
 * Zero-dependency modern SVG & Canvas charts for Admin & Customer Dashboards
 * Adapts seamlessly to Light & Dark themes
 */

(function () {
  'use strict';

  function isLightMode() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function getThemeColors() {
    var light = isLightMode();
    return {
      grid: light ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)',
      text: light ? '#64748b' : '#9ca3af',
      primary: '#2563eb',
      primaryGlow: light ? 'rgba(37, 99, 235, 0.15)' : 'rgba(37, 99, 235, 0.25)',
      gradientStop1: light ? 'rgba(37, 99, 235, 0.2)' : 'rgba(37, 99, 235, 0.35)',
      gradientStop2: light ? 'rgba(37, 99, 235, 0.0)' : 'rgba(37, 99, 235, 0.0)',
      barColor: '#3b82f6',
      barHover: '#2563eb'
    };
  }

  function renderLineChart(canvas, labels, dataPoints, title) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    var width = rect.width || 400;
    var height = rect.height || 200;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    var colors = getThemeColors();
    ctx.clearRect(0, 0, width, height);

    var padding = { top: 25, right: 20, bottom: 30, left: 45 };
    var chartW = width - padding.left - padding.right;
    var chartH = height - padding.top - padding.bottom;

    if (!dataPoints || dataPoints.length === 0) {
      dataPoints = [0, 0, 0, 0, 0, 0, 0];
      labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    }

    var maxVal = Math.max.apply(null, dataPoints);
    if (maxVal === 0) maxVal = 10;
    maxVal = Math.ceil(maxVal * 1.15);

    // Draw horizontal grid lines & Y labels
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.font = '11px sans-serif';
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    var steps = 4;
    for (var i = 0; i <= steps; i++) {
      var yVal = Math.round((maxVal / steps) * i);
      var yPos = padding.top + chartH - (chartH / steps) * i;

      ctx.beginPath();
      ctx.moveTo(padding.left, yPos);
      ctx.lineTo(padding.left + chartW, yPos);
      ctx.stroke();

      var labelStr = yVal >= 1000000 ? (yVal / 1000000).toFixed(1) + 'M' :
                     yVal >= 1000 ? (yVal / 1000).toFixed(0) + 'k' : yVal;
      ctx.fillText(labelStr, padding.left - 8, yPos);
    }

    // Calculate coordinate points
    var stepX = chartW / (dataPoints.length - 1 || 1);
    var points = [];
    for (var j = 0; j < dataPoints.length; j++) {
      var x = padding.left + j * stepX;
      var y = padding.top + chartH - (dataPoints[j] / maxVal) * chartH;
      points.push({ x: x, y: y, val: dataPoints[j], label: labels[j] || '' });
    }

    // Draw area gradient fill
    var grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    grad.addColorStop(0, colors.gradientStop1);
    grad.addColorStop(1, colors.gradientStop2);

    ctx.beginPath();
    ctx.moveTo(points[0].x, padding.top + chartH);
    for (var k = 0; k < points.length; k++) {
      ctx.lineTo(points[k].x, points[k].y);
    }
    ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Draw stroke line
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (var m = 1; m < points.length; m++) {
      // Smooth curve with quadratic control
      var xc = (points[m].x + points[m - 1].x) / 2;
      var yc = (points[m].y + points[m - 1].y) / 2;
      ctx.quadraticCurveTo(points[m - 1].x, points[m - 1].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Draw points and X labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (var n = 0; n < points.length; n++) {
      var pt = points[n];
      // Point circle
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = isLightMode() ? '#ffffff' : '#09090b';
      ctx.fill();
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2;
      ctx.stroke();

      // X Label
      ctx.fillStyle = colors.text;
      ctx.fillText(pt.label, pt.x, padding.top + chartH + 8);
    }
  }

  window.NKhoiCharts = {
    renderLineChart: renderLineChart
  };
})();
