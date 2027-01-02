/** Shared by editor dropdowns, definition links and server-side reference validation. */
export const REFERENCE_FIELDS = {
  bgm: ['bgm', 'key'],
  iconImage: ['statuses', 'key'],
  highlightPlayerStatuses: ['statuses', 'key'],
  highlightCardId: ['cards', 'key'],
  relatedCardIds: ['cards', 'key'],
  battleId: ['battles', 'key'],
  cards: ['cards', 'key'],
  cardId: ['cards', 'key'],
  artworkId: ['cards', 'key'],
  startingDeckIds: ['cards', 'key'],
  cardIds: ['cards', 'key'],
  relicId: ['relics', 'key'],
  requiredRelic: ['relics', 'key'],
  relicIds: ['relics', 'key'],
  retainedBlockRelicIds: ['relics', 'key'],
  excludedRelicIds: ['relics', 'key'],
  relics: ['relics', 'key'],
  sprite: ['enemySprites', 'key'],
  spriteId: ['characterSprites', 'key'],
  spriteIds: ['effectSprites', 'key'],
  conversationId: ['conversations', 'key'],
  introConversationId: ['conversations', 'key'],
  battleStartConversationId: ['conversations', 'key'],
  victoryConversationId: ['conversations', 'key'],
  deckIds: ['cards', 'key'],
  enemyIds: ['enemies', 'id'],
  defeatEnemyId: ['enemies', 'id'],
  playerState: ['playerStates', 'key'],
  sumStacks: ['statuses', 'key'],
};

// The enclosing priority group determines the references in its factors array.
export function referenceKey(key, parent, declaration) {
  if (declaration === 'PORTRAIT_FACTORS' && key === 'factors')
    return parent.entries.find(e => e.key === 'type')?.node.value ?? key;
  return key;
}

/** Image references use the enclosing definition's namespace. */
export function referenceFieldRule(key, declaration) {
  if (declaration?.startsWith('MAP_')) {
    const table=({boss:'enemies',sideBoss:'enemies',team:'enemies',finalTeam:'enemies',excludeEnemies:'enemies',rareSide:'mapSides',everyRoad:'mapTraps',card:'cards',relic:'relics',conversation:'conversations',sidePool:'mapSides',eventPool:'mapEvents',trapPool:'mapTraps',status:'statuses'})[key];
    if (table) return [table,'key'];
  }
  if (['ENEMY_AFTERSHOCKS_OVERLOAD', 'CONVERSATION_EVENTS'].includes(declaration) && key === 'effect') return ['statuses', 'key'];
  if (declaration === 'CONVERSATIONS' && (key === 'se' || key === 'sound')) return ['soundEffects', 'key'];
  if (['FAINTED_BASE_VOICE', 'VICTORY_DEFAULT_VOICE'].includes(declaration)) return ['voices','key'];
  if (declaration === 'TITLE_VOICES' && ['base','touchB','touchBTurnedOn','sigilTurnedOn'].includes(key)) return ['voices','key'];
  if (declaration === 'VOICE_COOLDOWN' && ['strongReleaseFile','files'].includes(key)) return ['voices','key'];
  if (declaration === 'PORTRAIT_FACTORS' && key === 'statuses') return ['statuses', 'key'];
  if (declaration === 'PORTRAIT_FACTORS' && key === 'states') return ['playerStates', 'key'];
  if (declaration === 'BGM_BINDINGS') return ['bgm', 'key'];
  if (declaration === 'CHARACTER_PORTRAIT_CARD_ALIASES') return ['cards', 'key'];
  if (key === 'pool' && ['STATUS_DESCRIPTIONS', 'RELIC_DEFINITIONS'].includes(declaration)) return ['intentPools', 'key'];
  if (key === 'iconImage' && declaration === 'RELIC_DEFINITIONS') return ['relics', 'key'];
  return REFERENCE_FIELDS[key];
}
