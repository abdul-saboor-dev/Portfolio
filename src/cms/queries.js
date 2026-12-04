export const PORTFOLIO_CONTENT_QUERY = `{
  "profile": *[_type == "profile" && _id == "profile"][0]{
    fullName,
    heroHeadline,
    heroStatements,
    heroIntroduction,
    projectsAction{label, destinationType, destinationValue},
    cvActionLabel,
    cvDownloadFilename,
    cvVisible,
    "taglines": taglines[]{text},
    portrait,
    "cv": select(defined(cvFile.asset) => {
      "url": cvFile.asset->url,
      "filename": coalesce(cvDownloadFilename, cvFile.asset->originalFilename),
      "title": coalesce(cvTitle, "Abdul Saboor | Curriculum Vitae"),
      "previewImageUrl": cvPreviewImage.asset->url,
      "downloadAvailable": coalesce(cvDownloadAvailable, true),
      "lastUpdated": cvLastUpdated
    })
  },
  "about": *[_type == "about" && _id == "about"][0]{
    heading,
    "paragraphs": paragraphs[].text,
    "narrative": coalesce(narrative, introduction)
  },
  "education": *[_type == "education" && visible != false] | order(order asc, startYear desc, _id asc){
    _id,
    institution,
    qualification,
    startYear,
    endYear,
    educationStage,
    status,
    academicYearLabel,
    description,
    "institutionLogoUrl": institutionLogo.asset->url,
    order
  },
  "skillsPresentation": *[_type == "skillsPresentation" && _id == "skillsPresentation"][0]{
    heading,
    description
  },
  "skills": *[_type == "skill" && visible == true] | order(order asc, name asc, _id asc){
    _id,
    name,
    "slug": slug.current,
    aliases,
    "category": category->title,
    "logoUrl": logo.asset->url,
    "alternateLogoUrl": alternateLogo.asset->url,
    "logoAlt": logo.alt,
    status,
    visible,
    order
  },
  "skillCategories": *[_type == "skillCategory"] | order(order asc, _createdAt asc){
    _id,
    title,
    description,
    order,
    "skills": *[_type == "skill" && references(^._id)] | order(order asc, _createdAt asc){
      _id,
      name,
      description,
      order
    }
  },
  "projects": *[_type == "project" && visible == true] | order(order asc, _createdAt asc){
    _id,
    title,
    "slug": slug.current,
    order,
    featured,
    coverImage,
    shortDescription,
    description,
    technologies,
    "technologyRefs": technologyRefs[]->{
      _id, name, "logoUrl": logo.asset->url, "logoAlt": logo.alt,
      "category": category->title
    },
    githubUrl,
    liveUrl,
    media,
    gallery{
      enabled, heading, introduction,
      images[]{
        _key, caption, featured, visible,
        "url": image.asset->url,
        "alt": image.alt,
        "width": image.asset->metadata.dimensions.width,
        "height": image.asset->metadata.dimensions.height
      }
    },
    caseStudy{
      ...,
      blocks[]{
        ...,
        "imageUrl": image.asset->url,
        "imageAlt": image.alt,
        "imageWidth": image.asset->metadata.dimensions.width,
        "imageHeight": image.asset->metadata.dimensions.height,
        "technologyRefs": technologyRefs[]->{
          _id, name, "logoUrl": logo.asset->url, "logoAlt": logo.alt,
          "category": category->title
        }
      }
    },
    seo,
    category,
    extendedDescription,
    projectRole,
    status,
    "desktopPreviewUrl": desktopPreview.asset->url,
    "desktopPreviewWidth": desktopPreview.asset->metadata.dimensions.width,
    "desktopPreviewHeight": desktopPreview.asset->metadata.dimensions.height,
    "imageAlt": desktopPreview.alt,
    showGithub,
    showLive,
    showDetails,
    showCaseStudy,
    visible
  },
  "creativeWork": *[_type == "creativeWork" && visible == true] | order(order asc, _createdAt asc){
    _id, title, "slug": slug.current, category, description, extendedDescription,
    order, visible, featured, alt, externalUrl, tools,
    liveUrl, githubUrl, showLive, showGithub, showDetails, showCaseStudy,
    caseStudy{
      ...,
      blocks[]{
        ...,
        "imageUrl": image.asset->url,
        "imageAlt": image.alt,
        "imageWidth": image.asset->metadata.dimensions.width,
        "imageHeight": image.asset->metadata.dimensions.height,
        "technologyRefs": technologyRefs[]->{
          _id, name, "logoUrl": logo.asset->url, "logoAlt": logo.alt,
          "category": category->title
        }
      }
    },
    "toolRefs": toolRefs[]->{
      _id, name, "logoUrl": logo.asset->url, "logoAlt": logo.alt,
      "category": category->title
    },
    series, video,
    additionalArtworks,
    gallery{
      enabled, heading, introduction,
      images[]{
        _key, caption, featured, visible,
        "url": image.asset->url,
        "alt": image.alt,
        "width": image.asset->metadata.dimensions.width,
        "height": image.asset->metadata.dimensions.height
      }
    },
    "artworkUrl": artwork.asset->url,
    "artworkRatio": artwork.asset->metadata.dimensions.aspectRatio,
    "fullSizeUrl": fullSize.asset->url,
    "fullSizeRatio": fullSize.asset->metadata.dimensions.aspectRatio
  },
  "projectsCopy": *[_type == "projectsSettings" && _id == "projectsSettings"][0]{
    developmentLabel, creativeLabel, buildDescription, designDescription,
    creativeIntroduction, closingTitle, closingDescription,
    creativeClosingTitle, creativeClosingDescription
  },
  "contact": *[_type == "contact" && _id == "contact"][0]{
    headline,
    supportingCopy,
    email,
    availability,
    feedbackEnabled,
    feedbackHeading,
    feedbackCopy,
    "crowdSpriteUrl": crowdSprite.asset->url,
    "socialLinks": socialLinks[] | order(order asc){label, url, order, visible}
  },
  "siteSettings": *[_type == "siteSettings" && _id == "siteSettings"][0]{
    siteTitle,
    siteUrl,
    copyrightYear,
    analyticsEnabled,
    useManualCopyrightYear,
    navigationLabels,
    sectionIndicators,
    uiLabels,
    "faviconUrl": favicon.asset->url,
    seo{metaTitle, metaDescription, canonicalUrl, noIndex, "openGraphImageUrl": openGraphImage.asset->url}
  }
}`;
