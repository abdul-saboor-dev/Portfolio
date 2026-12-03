# Editing projects in Sanity Studio

Open the [hosted Portfolio Studio](https://abdul-saboor-portfolio.sanity.studio/) and sign in with an account that can edit this Sanity project. The portfolio reads **published** records; drafts are visible only in authenticated Presentation preview. Nothing in this guide requires changing the existing published projects.

## Add a Development project

1. Open **Projects** in the Studio sidebar, choose **Create new**, then **Project**.
2. In **Content**, enter **Title** and use **Generate** beside **Slug**. Fill **Category** and **Short description**; the latter appears beside the selected gallery screenshot. Choose a nonnegative **Display order** (lower numbers appear first). **Project role**, **Status**, and **Featured project** are optional.
3. Under **Technologies**, select one or more **Skills Library** records. Hidden skills can still be selected. Use the older **Legacy technology labels** only for an existing record that has not yet been converted. At least one technology or legacy label is required, and duplicate selections are rejected.
4. In **Screenshots and media**, upload the required **Desktop preview** (PNG, WebP, or JPEG; at least 640 × 360 px) and provide its **Alternative text**. This is the landscape image used in the gallery on desktop and mobile. **Cover image** and **Additional screenshots** are optional; Cover image does not replace Desktop preview.
5. Add optional URLs and actions in **Links** as described below. Turn on **Show on portfolio** only when the record is ready. Preview it in **Presentation**, check the gallery and project window at desktop and mobile widths, then **Publish**.

Publishing alone does not show a project whose **Show on portfolio** switch is off. The gallery order and scroll progression derive from the published, visible records.

## Add a Creative project

1. Open **Creative work**, choose **Create new**, then **Creative work**.
2. Enter **Title**, generate **Slug**, and fill **Category** and **Description**. Set **Display order**. The category and description appear beside the selected artwork.
3. In **Artwork**, upload the required **Artwork** image (PNG, WebP, or JPEG; at least 600 px in each direction) and fill **Alternative text**. An optional **Full-size artwork** replaces the gallery image only in **View artwork**. **Additional artworks** and **Supporting image gallery** are optional.
4. In **Additional details**, select optional **Tools and technologies** from the Skills Library. Configure optional URLs and project window content as below. Turn on **Show on portfolio**, review in Presentation, then **Publish**.

Artwork selection in the public gallery uses its existing arrows and swipe interaction; publishing a record does not require changing frontend code.

## Optional gallery actions

| Action     | Studio fields                                                                                                                             | Result                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Live       | **Live project URL** + **Show live link** for Development; **Live URL** (or existing **External link**) + **Show live link** for Creative | Opens the site in a new tab. A URL alone does not show the link when the switch is off.        |
| GitHub     | **GitHub URL** + **Show GitHub link**                                                                                                     | Opens the repository in a new tab.                                                             |
| Details    | **Extended description** + **Enable project details**                                                                                     | Opens the shorter project window; an enabled **Supporting image gallery** can follow the text. |
| Case Study | Add a visible block in **Detailed case study** / **Editorial case study**, then turn on **Enable case study**                             | Opens the editorial case study window.                                                         |

The action switches require their supporting URL or content before publication. When **Details** and **Case Study** are both enabled and the case study has visible content, **Case Study** takes priority; the gallery shows one project-window action. Turning the case study off exposes Details again if its switch and extended description remain set. The main **View artwork** action for Creative work remains independent.

## Build an editorial case study

1. Open the project in **Projects** or **Creative work**. Add the optional **Extended description** if you want more context near the opening. In **Advanced details** (Development) or **Additional details** (Creative), enable **Enable case study** to reveal **Detailed case study** / **Editorial case study**.
2. Add an optional **Extended introduction**. Add at least one chapter to **Ordered editorial chapters**. Drag chapters to reorder them. Turn **Show this chapter** off to hide a chapter without deleting it. Visible chapter numbers are assigned automatically.
3. Choose chapter types for the story you can substantiate:

   - **Editorial statement**: large headline and supporting paragraph.
   - **Text and media**: heading, one to four paragraphs, optional image, alternative text, caption, and left/right image placement.
   - **Individual contribution**: verified personal responsibilities and supporting detail.
   - **Feature exploration**: feature explanation, optional annotation, and optional **Gallery image key** referencing an existing supporting image.
   - **Engineering decision**: requirement, implemented decision, reasoning, and optional tradeoff.
   - **System architecture**: explanation, two to eight ordered layers, and optional related technologies.
   - **Technology stack**: Skills Library technologies used in the work.
   - **Supporting image gallery chapter**: positions the enabled supporting gallery in the chapter sequence.
   - **Current outcome and roadmap**: implemented versus planned functionality, with optional verified evidence.
   - **Closing statement**: final headline and supporting text.

4. For **Technology stack** or **System architecture**, select published **Skills Library** records in **Technologies** / **Related technologies**. The project's own **Technologies** / **Tools and technologies** control the opening summary. Hidden Skills-scene records remain selectable.
5. The primary **Desktop preview** or **Artwork** image is reused automatically in the project window; do not upload a duplicate for the opening. Preview through Studio **Presentation**, use the project’s **Case Study** action, inspect the full document and nested image viewer, then **Publish**.

Use factual wording for roles, outcomes, evidence, and metrics. The hidden legacy Overview/Challenge/Approach/Outcome fields are retained for old records; create new stories with **Ordered editorial chapters**.

## Supporting bento gallery

Open **Supporting image gallery** in **Screenshots and media** (Development) or **Artwork** (Creative). Turn on **Show gallery**, add up to **10** items to **Ordered supporting images**, and drag them into the desired order. Each item needs an **Image** and its image **Alternative text**; **Caption**, **Prefer a larger display role**, and **Show this image** are optional. Hide an item temporarily with its visibility switch, or remove/replace its image in Studio. At least one image must remain visible while the gallery is enabled.

The bento layout accepts mixed landscape and portrait ratios and assigns display roles from the image proportions; **Prefer a larger display role** requests a larger tile where space allows. In Details, the enabled gallery follows the extended description. In a case study, add a **Supporting image gallery chapter** where it should appear; that chapter only renders when the gallery is enabled and has images. Clicking a tile opens the nested full-image viewer.

## Add a technology without adding a Skills-scene icon

Open **Skills Library → All skills**, create a **Skill**, and enter **Name** (for example, Zod), generate **Slug**, choose a **Category**, upload a **Logo** with **Alternative text**, and select **Status**. Leave **Show on portfolio** **off**, then **Publish**. The hidden skill stays available in project **Technologies**, **Tools and technologies**, and case study technology selectors without joining the main Skills animation. **Display order** matters only if you later make it visible there.

## Preview and publish safely

Use Studio **Presentation** to inspect drafts in the authenticated portfolio preview. Click an annotated heading, description, or image to open its corresponding editor. Draft content refreshes in the preview; the public portfolio continues to use published content. Check the exact record, its gallery position, optional action, long-form window, and mobile layout. Publish only when the Studio validation passes and the preview reads correctly. For a reversible editorial check, keep changes in a draft or restore the original content before publishing.

The hosted Presentation click-to-edit mapping has been verified. This guide does not assert that every optional case study field has been exercised with live production content; review a newly created draft in Presentation before publishing it.
