// Interactive seat map: steering wheel, aisle gap, ladies seats, legend.
import { esc } from '../utils/dom.js';
export function seatMapHtml(seatMap, selected) {
  const cols = seatMap.layout === '2+1' ? 3 : 4;
  const aisleAfter = 2;
  const rows = seatMap.rows.map((row) => {
    const cells = row.map((seat, i) => {
      const isSelected = selected.includes(seat.label);
      const cls = seat.status === 'booked' ? 'seat-booked' : isSelected ? 'seat-selected' : 'seat-available';
      const ladies = seat.ladies ? ' seat-ladies' : '';
      const aisle = i === aisleAfter - 1 && cols > aisleAfter ? '<span class="aisle"></span>' : '';
      return `<button type="button" class="seat ${cls}${ladies}" data-seat="${esc(seat.label)}"
        ${seat.status === 'booked' ? 'disabled' : ''} aria-pressed="${isSelected}"
        title="${esc(seat.label)}${seat.ladies ? ' · ladies seat' : ''}">${esc(seat.label)}</button>${aisle}`;
    }).join('');
    return `<div class="seat-row">${cells}</div>`;
  }).join('');
  return `<div class="seatmap">
    <div class="seatmap-front"><span>Front</span><span class="steering" title="Driver"></span></div>
    ${rows}
    <div class="seat-legend">
      <span><i class="seat seat-available"></i> Available</span>
      <span><i class="seat seat-selected"></i> Selected</span>
      <span><i class="seat seat-booked"></i> Booked</span>
      <span><i class="seat seat-available seat-ladies"></i> Ladies</span>
    </div>
  </div>`;
}
