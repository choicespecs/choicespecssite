export function projectCategory(project, { categoryOrder, nameRules }) {
    const byName = name => categoryOrder.find(category => category.name === name);
    if (project.category) return byName(project.category);

    const topicMatch = categoryOrder.find(({ name }) =>
        project.topics.includes(name.toLowerCase().replace(/\s+/g, "-"))
    );
    if (topicMatch) return topicMatch;

    // Match whole words across kebab-case, underscores, dots and camelCase.
    const slug = project.name.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const rule = nameRules.find(({ contains, suffixes }) =>
        contains ? `-${slug}-`.includes(`-${contains}-`)
                 : suffixes.some(suffix => `-${slug}`.endsWith(`-${suffix}`))
    );
    return rule && byName(rule.category);
}
