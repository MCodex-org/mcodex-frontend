export function profileFields(profile) {
  return {
    display_name: profile.display_name,
    username: profile.username,
    about: profile.about ?? "",
  };
}

export function profileChanges(profile, draft, avatar) {
  const changes = {};
  for (const [key, value] of Object.entries(profileFields(profile))) {
    if (draft[key] !== value) changes[key] = draft[key];
  }
  if (avatar?.file) changes.avatar = avatar.file;
  if (avatar?.remove && profile.avatar_url) changes.remove_avatar = "true";
  return changes;
}

export function profileErrors(draft) {
  const errors = {};
  if ([...draft.display_name.trim()].length < 3 || [...draft.display_name].length > 30) {
    errors.display_name = "browser.nameLength";
  }
  if (!/^[a-z0-9_-]{3,30}$/.test(draft.username)) errors.username = "browser.usernameHelp";
  return errors;
}
