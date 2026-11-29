import L from 'leaflet';
import masterCsv from '../data/master.csv?raw';
import { FIELDS } from '../config/fields';
import { parseCsv } from '../lib/csv';
import { masterPhotoUrls, photoIcon } from '../lib/photos';

const LABELS = {
  lat: 'Latitude',
  lon: 'Longitude',
  ...Object.fromEntries(FIELDS.map((f) => [f.key, f.label])),
};

export function showMasterPoints(map, onAddPhotos) {
  const [header = [], ...rows] = parseCsv(masterCsv);
  const layer = L.featureGroup().addTo(map);
  const located = [];

  for (const row of rows) {
    const point = Object.fromEntries(header.map((h, i) => [h, (row[i] ?? '').trim()]));
    const lat = Number(point.lat);
    const lon = Number(point.lon);
    if (!point.lat || !point.lon || !(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) continue;
    located.push({ point, latlng: L.latLng(lat, lon) });
    const photos = masterPhotoUrls(point.photos);
    const marker = photos.length ? L.marker([lat, lon], { icon: photoIcon(photos[0]) }) : L.marker([lat, lon]);
    marker.bindPopup(() => buildDetails(point, photos, onAddPhotos && (() => {
      map.closePopup();
      onAddPhotos(point);
    }))).addTo(layer);
  }

  if (layer.getLayers().length) {
    const fit = () => map.fitBounds(layer.getBounds(), { padding: [24, 24] });
    if (map.getSize().x) fit();
    else map.once('resize', fit);
  }

  if (!onAddPhotos) {
    L.control.layers(null, { 'Uncertainty circles (repeat reports)': repeatCircles(located) }, { collapsed: false }).addTo(map);
  }
}

function repeatCircles(located) {
  const byName = new Map();
  for (const entry of located) {
    if (!entry.point.name) continue;
    if (!byName.has(entry.point.name)) byName.set(entry.point.name, []);
    byName.get(entry.point.name).push(entry);
  }

  const circles = L.layerGroup();
  for (const [name, reports] of byName) {
    if (reports.length < 2) continue;
    const center = L.latLng(
      reports.reduce((sum, r) => sum + r.latlng.lat, 0) / reports.length,
      reports.reduce((sum, r) => sum + r.latlng.lng, 0) / reports.length
    );
    const radius = Math.max(...reports.map((r) => center.distanceTo(r.latlng) + (Number(r.point.horizontal_rms_m) || 0)));
    let spread = 0;
    for (const a of reports) for (const b of reports) spread = Math.max(spread, a.latlng.distanceTo(b.latlng));

    L.circle(center, { radius, className: 'uncertainty-circle' })
      .bindPopup(() => buildCircleDetails(name, reports, spread, radius))
      .addTo(circles);
  }
  return circles;
}

function buildCircleDetails(name, reports, spread, radius) {
  const box = document.createElement('div');
  box.className = 'point-details';
  const title = document.createElement('strong');
  title.textContent = `${name}: reported ${reports.length} times`;
  const summary = document.createElement('p');
  summary.textContent = `Reports up to ${spread.toFixed(2)} m apart. Circle radius ${radius.toFixed(2)} m.`;
  const list = document.createElement('ul');
  for (const r of reports) {
    const item = document.createElement('li');
    const accuracy = r.point.horizontal_rms_m ? `, ±${r.point.horizontal_rms_m} m` : '';
    item.textContent = `${r.point.source || 'Unknown source'}${accuracy}`;
    list.append(item);
  }
  box.append(title, summary, list);
  return box;
}

function buildDetails(point, photos, onAddPhotos) {
  const box = document.createElement('div');
  box.className = 'point-details';
  const title = document.createElement('strong');
  title.textContent = point.name || 'Unnamed point';
  box.append(title);

  if (photos.length) {
    const gallery = document.createElement('div');
    gallery.className = 'point-photos';
    for (const url of photos) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      link.append(img);
      gallery.append(link);
    }
    box.append(gallery);
  }

  const list = document.createElement('dl');
  for (const [key, value] of Object.entries(point)) {
    if (key === 'name' || key === 'photos' || !value) continue;
    const dt = document.createElement('dt');
    dt.textContent = LABELS[key] ?? key;
    const dd = document.createElement('dd');
    dd.textContent = value;
    list.append(dt, dd);
  }
  box.append(list);

  if (onAddPhotos) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Add photos to this point';
    button.addEventListener('click', onAddPhotos);
    box.append(button);
  }
  return box;
}
