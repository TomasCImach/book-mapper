# Mapped Fiction Tracking Plan

Last updated 2026-12-30

## Overview

- Tools: Google Tag Manager, GA4
- Site: https://www.mappedfiction.com
- Implementation: Vite loads GTM when `VITE_GTM_ID` is set at build time.
- Data policy: Do not send PII. Link tracking strips query strings and hashes before pushing URLs to `dataLayer`.

## Deployment

Set the GTM container ID before building:

```sh
VITE_GTM_ID=GTM-XXXXXXX npm run build
```

In hosted environments, add `VITE_GTM_ID` as a production build environment variable. The value is not secret, but it must be present during the Vite build because client env variables are baked into the static bundle.

## GTM Setup

1. Create a GA4 Google Tag in GTM using the GA4 measurement ID.
2. Fire the GA4 Google Tag on Initialization or All Pages.
3. Add the map events to the anchored allowlist in `Custom - Mapped Fiction App Events`. The existing dynamic `GA4 - Core App Events` tag uses `{{Event}}`, `method`, `book_id`, and route metadata.
4. Keep the seven dedicated guide and trending tags outside this trigger. Each event must fire one GA4 tag.
5. Test with GTM Preview and GA4 DebugView before publishing.

## Events

| Event Name | Description | Key Properties | Trigger |
| --- | --- | --- | --- |
| `page_context_viewed` | Page loaded with route metadata. | `page_path`, `page_title`, `route_kind`, `book_id`, `chapter_number`, `location_id`, `author_slug`, `route_catalog` | Every page load |
| `map_viewed` | Map component mounted, including pages where rendering later fails. | `route_kind`, `book_id`, `chapter_number` or `guide` and `entry_id`, `has_deep_link` | Once per map page |
| `map_ready` | Guide SVG mounted, local route sources rendered or 3D scene loaded. | `method` (guide, local, globe), `book_id` | First ready renderer |
| `map_visible` | At least 50% of the chart or canvas intersects the viewport continuously for 1 s in a visible tab. | `method`, `book_id` | Once per opening |
| `map_first_interaction` | First effective manual map gesture, selection, layer or chapter change, including confirmed playback. | `method`, `book_id` | Once after visibility. An earlier action waits for visibility. |
| `map_zoomed` / `map_panned` / `map_rotated` | Manual zoom, pan or rotation. | `method`, `book_id` | Once per gesture type per opening. Excludes automatic framing. |
| `map_load_error` | Module, render, style, source, WebGL failure or 30 s without readiness. | `method` (fixed code) | Once per code per page, including recoverable errors |
| `guide_action_clicked` | Reader used the prominent, story-specific shortcut. | `method` (target entry ID), `book_id` | In-page shortcut |
| `trending_opened` | Visitor follows a link to Trending Now. | `link_location`, `link_path` | Navigation link |
| `trending_map_clicked` | Visitor selects a featured map. | `link_location`, `link_path` | Home or Trending Now |
| `guide_opened` | Visitor follows a guide link. | `link_location`, `link_path` | Reading guide tabs or map controls |
| `guide_entry_selected` | Visitor changes the selected question, leg or house. | `guide`, `book_id`, `entry_id` | Interactive map or list |
| `map_layer_selected` | Visitor chooses a geography. | `guide`, `layer` | Novel or filming layer |
| `guide_chapter_clicked` / `guide_explorer_clicked` | Visitor opens the chapter or complete route. | `link_location`, `link_path` | Map links below the figure |
| `book_selected` | Visitor selected a different book. | `book_id`, `book_title`, `previous_book_id`, `method` | Book selector change |
| `chapter_selected` | Visitor moved to a different chapter. | `book_id`, `book_title`, `chapter_number`, `chapter_title`, `previous_chapter`, `method` | Previous/next buttons or committed chapter slider change |
| `chapter_playback_requested` | Play or restart intent. | `book_id`, `chapter_number`, `method` | Playback button |
| `chapter_playback_started` | First automatic forward chapter change per playback. | `book_id`, `chapter_number`, `previous_chapter` | First successful timer tick |
| `chapter_playback_paused` | Visitor paused chapter playback. | `book_id`, `book_title`, `chapter_number` | Playback button |
| `route_segment_selected` | Visitor selected a route segment. | `book_id`, `book_title`, `segment_id`, `segment_title`, `chapter_start`, `chapter_end`, `medium`, `medium_label`, `distance_km`, `method` | Segment list or 3D route tube |
| `depth_mode_toggled` | Visitor toggled exaggerated depth mode. | `book_id`, `book_title`, `chapter_number`, `depth_exaggerated` | Depth checkbox |
| `map_reset` | Visitor reset the map controls. | `book_id`, `previous_chapter`, `chapter_number`, `previous_depth_exaggerated`, `depth_exaggerated` | Reset button |
| `context_panel_opened` | Visitor opened focused context. | `route_kind`, `book_id`, `chapter_number`, `location_id`, `author_slug` | Context chip |
| `context_panel_closed` | Visitor closed focused context. | `route_kind`, `book_id`, `chapter_number`, `location_id`, `author_slug` | Context close button |
| `location_appearance_selected` | Visitor switched to a location's appearance in another book/chapter. | `location_id`, `location_name`, `book_id`, `book_title`, `chapter_number` | Location context appearance button |
| `source_link_clicked` | Visitor opened a source/reference link. | `link_text`, `link_url`, `link_domain`, `link_path`, `link_outbound`, `link_location` | Gutenberg/source links |
| `navigation_link_clicked` | Visitor used an explicit app navigation link. | `link_text`, `link_url`, `link_domain`, `link_path`, `link_outbound`, `link_location` | App navigation links |
| `link_clicked` | Visitor clicked a static SEO document link. | `link_text`, `link_url`, `link_domain`, `link_path`, `link_outbound`, `link_location` | Links in prerendered SEO content |

## Organic exploration

Use a closed user funnel with the Google organic session segment. Allow indirect steps up to 30 minutes apart.

`session_start → map_viewed → map_ready → map_visible → map_first_interaction`

The map exploration rate is the final step divided by visible maps. Keep the separate ratio to map openings for operational diagnosis. Only compare full days after rollout. The previous eleven-action definition is historical and cannot be backfilled. Visibility measures the canvas or chart rectangle in the viewport. It does not detect overlapping controls or attention. Context panels, ordinary links and playback intent alone do not qualify.

## Recommended GA4 Custom Dimensions

| Name | Scope | Parameter |
| --- | --- | --- |
| Route kind | Event | `route_kind` |
| Book ID | Event | `book_id` |
| Chapter number | Event | `chapter_number` |
| Segment ID | Event | `segment_id` |
| Interaction method | Event | `method` |
| Travel medium | Event | `medium` |
| Link location | Event | `link_location` |
| Link outbound | Event | `link_outbound` |

## Recommended Key Events

| Key Event | Why |
| --- | --- |
| `book_selected` | Indicates exploration beyond the default loaded book. |
| `route_segment_selected` | Indicates active route inspection. |
| `chapter_playback_started` | Indicates high-intent map engagement. |
| `source_link_clicked` | Indicates source verification or outbound research intent. |

## UTM Convention

- Use lowercase values.
- Use underscores for multiword campaign names.
- Recommended pattern: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`.
- Example: `?utm_source=newsletter&utm_medium=email&utm_campaign=june_book_launch&utm_content=hero_cta`

## Validation Checklist

- GTM Preview shows the container loading on the homepage and prerendered catalog pages.
- GA4 DebugView receives `page_context_viewed` and `map_viewed`.
- Book selector, route segment, playback, depth toggle, and source link events fire once per action.
- Event parameters populate in GA4.
- No email addresses, names from forms, query strings, or other PII appear in event parameters.
