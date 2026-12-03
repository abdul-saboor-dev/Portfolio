const hasText = (value) => typeof value === 'string' && value.trim().length > 0;

export function projectWindowMode(project) {
  const study = project.caseStudy;
  const hasStudy =
    study &&
    (hasText(study.introduction) ||
      (Array.isArray(study.blocks) &&
        study.blocks.some((block) => block?.visible !== false)) ||
      ['overview', 'challenge', 'approach', 'outcome'].some(
        (field) => Array.isArray(study[field]) && study[field].length,
      ));
  if (project.showCaseStudy && hasStudy) return 'caseStudy';
  if (project.showDetails && hasText(project.extendedDescription)) return 'details';
  return null;
}

export function projectExternalActions(project, kind = 'development') {
  const liveUrl = project.liveUrl || (kind === 'creative' ? project.externalUrl : null);
  return {
    live: project.showLive && liveUrl ? liveUrl : null,
    github: project.showGithub && project.githubUrl ? project.githubUrl : null,
  };
}
