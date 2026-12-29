<script setup lang="ts">
import { airports, areas, ground, icons, navaidRoles, navaids, obstacles, points, turned, waypoints } from "./gallery.ts";
</script>

# Symbols

[`@aixm-ts/symbols`](/packages/symbols) made all images of this page. Below each one is what it is for.

The symbols of charts follow the convention of Annex 4 of ICAO, with drawings of our own. They are not from
ICAO, and **not for navigation**.

## Navigation aids

`chartSymbol({ "@type": "Navaid", type: "VOR_DME" })`

<div class="gallery"><figure v-for="item in navaids" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Points

`chartSymbol({ "@type": "DesignatedPoint" }, { role: { reporting: "COMPULSORY" } })`

A compulsory reporting point is filled, and one to fly over has a ring. `chartRoles` finds out which they are.

<div class="gallery"><figure v-for="item in points" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

**Waypoints,** with `isWaypoint`:

<div class="gallery"><figure v-for="item in waypoints" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

**Navigation aids** have the same:

<div class="gallery"><figure v-for="item in navaidRoles" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Airports and heliports

`chartSymbol({ "@type": "AirportHeliport", controlType: "CIVIL" })`

<div class="gallery"><figure v-for="item in airports" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Obstacles

`chartSymbol({ "@type": "VerticalStructure", lighted: "YES" })`

<div class="gallery"><figure v-for="item in obstacles" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Holdings and localizers

`chartSymbol({ "@type": "HoldingPattern", inboundCourse: 90, turnDirection: "RIGHT" })`

They are turned by their course, and not to scale.

<div class="gallery"><figure v-for="item in turned" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## On and around airports

`chartSymbol({ "@type": "AirportHotSpot" })`

<div class="gallery"><figure v-for="item in ground" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

## Airspaces

`chartStyle({ "@type": "Airspace", type: "D", designator: "EAD4" })`

`chartStyle` gives the color, the line and the text as plain data, and `edgePath` makes what is along the edge.
A few lines of SVG draw them here.

<div class="gallery"><figure v-for="{ code, path, edge, isEdgeFilled, style } in areas" :key="code"><svg width="200" height="120" viewBox="0 0 200 120" role="img" :aria-label="style.label"><path :d="edge" :fill="isEdgeFilled ? style.color : 'none'" :stroke="isEdgeFilled ? 'none' : style.color" :opacity="style.edgeOpacity" /><path :d="path" fill="none" :stroke="style.color" :stroke-width="style.width" :stroke-dasharray="style.dashes.join(' ')" /><text v-for="(line, i) in style.text.split('\n')" :key="i" x="104" :y="64 + (i - (style.text.split('\n').length - 1) / 2) * 16" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="600" :fill="style.color">{{ line }}</text></svg><figcaption>{{ code }}</figcaption></figure></div>

## Icons

`aixmIcon("Airspace")`

These are the [icons of the AIXM team](https://github.com/aixm/symbols), under the BSD 3-Clause License. They tell
the type of a feature and nothing else, so they are for legends and lists.

<div class="gallery"><figure v-for="item in icons" :key="item.code"><span role="img" :aria-label="item.label" v-html="item.svg" /><figcaption>{{ item.code }}</figcaption></figure></div>

<style scoped>
.gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
}
.gallery figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-width: 84px;
  margin: 0;
  padding: 10px;
  border-radius: 8px;
  /* As a map, also in the dark: the symbols are made for a light one. */
  background: #f3f4ef;
}
.gallery figcaption {
  color: #44483f;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  text-align: center;
}
</style>
