const posts = [2395, 2396, 2397, 2398, 2399, 2408, 2409, 2410, 2411];

export function archiveTeamHref(number: number) {
  return `/flyvision-2026/team/team-${number}`;
}

export function archiveTeamVkUrl(number: number) {
  return `https://vk.ru/wall-121722754_${posts[number - 1]}`;
}
