/**
 * Export cry data as CSV or JSON
 */

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCSV(value) {
  if (value == null) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

export function exportAsCSV(cries) {
  const headers = ['Date', 'Intensity', 'Trigger', 'Note', 'Duration', 'Mood After', 'Location', 'Visibility', 'Hugs'];
  const rows = cries.map(cry => [
    new Date(cry.createdAt).toLocaleString(),
    cry.intensity,
    cry.triggerLabel || cry.trigger || '',
    cry.triggerNote || '',
    cry.duration || '',
    cry.moodAfter || '',
    cry.location || '',
    cry.visibility || '',
    cry.hugs || 0,
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(','),
    ...rows.map(row => row.map(escapeCSV).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const date = new Date().toISOString().split('T')[0];
  triggerDownload(blob, `teardrop-cries-${date}.csv`);
}

export function exportAsJSON(cries) {
  const exportData = cries.map(cry => ({
    date: cry.createdAt,
    intensity: cry.intensity,
    trigger: cry.triggerLabel || cry.trigger || null,
    note: cry.triggerNote || null,
    duration: cry.duration || null,
    moodAfter: cry.moodAfter || null,
    location: cry.location || null,
    visibility: cry.visibility || null,
    hugs: cry.hugs || 0,
  }));

  const jsonContent = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const date = new Date().toISOString().split('T')[0];
  triggerDownload(blob, `teardrop-cries-${date}.json`);
}
