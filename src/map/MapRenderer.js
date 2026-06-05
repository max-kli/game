import * as d3 from 'd3';
import { getDisplayName } from '../data/countryMapping.js';

export class MapRenderer {
  constructor(svgElement, tooltipElement, onProvinceClick, onProvinceHover) {
    this.svg = d3.select(svgElement);
    this.tooltip = tooltipElement;
    this.onProvinceClick = onProvinceClick;
    this.onProvinceHover = onProvinceHover;
    this.provinces = [];
    this.colorScale = d3.scaleOrdinal(d3.schemeTableau10);
    this.countryColors = new Map();
    this.selectedProvinceId = null;
    this.highlightedNeighbors = new Set();
    this.attackableIds = new Set();
    this.movableIds = new Set();

    const rect = svgElement.getBoundingClientRect();
    this.width = rect.width || 800;
    this.height = rect.height || 600;

    this.svg.attr('viewBox', `0 0 ${this.width} ${this.height}`);

    this.g = this.svg.append('g').attr('class', 'map-group');
    this.provinceLayer = this.g.append('g').attr('class', 'provinces');
    this.divisionLayer = this.g.append('g').attr('class', 'divisions');

    this.projection = d3.geoNaturalEarth1();
    this.path = d3.geoPath().projection(this.projection);

    this.zoom = d3
      .zoom()
      .scaleExtent([0.5, 8])
      .on('zoom', (event) => {
        this.g.attr('transform', event.transform);
      });

    this.svg.call(this.zoom);
  }

  getCountryColor(countryId) {
    if (countryId === 'france') return '#0000ff';
    if (countryId === 'soviet_union') return '#8B0000';
    if (countryId === 'italy') return '#006400';
    if (countryId === 'germany') return '#333333';
    if (countryId === 'belgium') return '#FFD700';
    if (!this.countryColors.has(countryId)) {
      this.countryColors.set(countryId, this.colorScale(this.countryColors.size));
    }
    return this.countryColors.get(countryId);
  }

  render(provinces, divisions) {
    this.provinces = provinces;

    const collection = { type: 'FeatureCollection', features: provinces.map((p) => p.feature) };
    this.projection.fitExtent(
      [[20, 20], [this.width - 20, this.height - 20]],
      collection
    );
    this.path.projection(this.projection);

    const self = this;

    this.provinceLayer
      .selectAll('path.province')
      .data(provinces, (d) => d.id)
      .join('path')
      .attr('class', (d) => {
        let cls = 'province';
        if (d.id === self.selectedProvinceId) cls += ' selected';
        if (self.highlightedNeighbors.has(d.id)) cls += ' neighbor-highlight';
        if (self.attackableIds.has(d.id)) cls += ' attackable';
        if (self.movableIds.has(d.id)) cls += ' movable';
        return cls;
      })
      .attr('d', (d) => this.path(d.feature))
      .attr('fill', (d) => this.getCountryColor(d.ownerId))
      .attr('fill-opacity', 0.85)
      .on('click', (event, d) => {
        event.stopPropagation();
        this.onProvinceClick(d.id);
      })
      .on('mouseenter', (event, d) => {
        this.showTooltip(event, d, divisions);
        this.onProvinceHover?.(d.id);
      })
      .on('mousemove', (event) => {
        this.moveTooltip(event);
      })
      .on('mouseleave', () => {
        this.hideTooltip();
      });

    this.renderDivisions(provinces, divisions);
  }

  renderDivisions(provinces, divisions) {
    const provinceCentroids = new Map();
    for (const p of provinces) {
      const centroid = this.path.centroid(p.feature);
      provinceCentroids.set(p.id, centroid);
    }

    const divisionsByProvince = new Map();
    for (const div of divisions) {
      if (!divisionsByProvince.has(div.provinceId)) {
        divisionsByProvince.set(div.provinceId, []);
      }
      divisionsByProvince.get(div.provinceId).push(div);
    }

    const markers = [];
    for (const [provinceId, divs] of divisionsByProvince) {
      const centroid = provinceCentroids.get(provinceId);
      if (!centroid || isNaN(centroid[0])) continue;
      divs.forEach((div, i) => {
        markers.push({
          ...div,
          x: centroid[0] + (i - (divs.length - 1) / 2) * 12,
          y: centroid[1],
        });
      });
    }

    const markerGroups = this.divisionLayer
      .selectAll('g.division-marker')
      .data(markers, (d) => d.id)
      .join('g')
      .attr('class', 'division-marker')
      .attr('transform', (d) => `translate(${d.x},${d.y})`);

    markerGroups.selectAll('circle').data((d) => [d]).join('circle').attr('r', 7);

    markerGroups
      .selectAll('text')
      .data((d) => [d])
      .join('text')
      .text((d) => d.strength);
  }

  setSelection(provinceId, neighbors = [], attackable = [], movable = []) {
    this.selectedProvinceId = provinceId;
    this.highlightedNeighbors = new Set(neighbors);
    this.attackableIds = new Set(attackable);
    this.movableIds = new Set(movable);
  }

  updateHighlights() {
    this.provinceLayer.selectAll('path.province').attr('class', (d) => {
      let cls = 'province';
      if (d.id === this.selectedProvinceId) cls += ' selected';
      if (this.highlightedNeighbors.has(d.id)) cls += ' neighbor-highlight';
      if (this.attackableIds.has(d.id)) cls += ' attackable';
      if (this.movableIds.has(d.id)) cls += ' movable';
      return cls;
    });
  }

  showTooltip(event, province, divisions) {
    const ownerName = getDisplayName(province.ownerId);
    const provinceDivs = divisions.filter((d) => d.provinceId === province.id);
    const divText =
      provinceDivs.length > 0
        ? `<br/>Divisions: ${provinceDivs.map((d) => `${d.name} (${d.strength})`).join(', ')}`
        : '';
    this.tooltip.innerHTML = `<strong>${getDisplayName(province.id)}</strong><br/>Owner: ${ownerName}${divText}`;
    this.tooltip.classList.remove('hidden');
    this.moveTooltip(event);
  }

  moveTooltip(event) {
    const container = this.svg.node().parentElement;
    const rect = container.getBoundingClientRect();
    this.tooltip.style.left = `${event.clientX - rect.left + 12}px`;
    this.tooltip.style.top = `${event.clientY - rect.top + 12}px`;
  }

  hideTooltip() {
    this.tooltip.classList.add('hidden');
  }

  getLegendEntries() {
    return [...this.countryColors.entries()].map(([id, color]) => ({
      id,
      name: getDisplayName(id),
      color,
    }));
  }
}
