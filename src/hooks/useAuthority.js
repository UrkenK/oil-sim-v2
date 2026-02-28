import { useGame } from '../context/GameContext';
import { canExecute, getAuthorityMessage, getRequiredRoles } from '../multiplayer/ActionRouter';
import { useTranslation } from '../i18n/I18nProvider';

const ROLE_NAMES_RU = {
  geologist: 'Геолог',
  engineer: 'Буровой инженер',
  finance: 'Финансовый директор',
  operations: 'Директор по эксплуатации',
};

/**
 * Hook for checking multiplayer authority in components.
 * In solo mode, everything is authorized.
 *
 * Usage:
 *   const { isAuthorized, authProps } = useAuthority();
 *   <button {...authProps('selectGeological')} onClick={...}>
 *
 * authProps returns { disabled, title } if unauthorized,
 * or empty object if authorized.
 */
export const useAuthority = () => {
  const { gameMode, multiplayerState } = useGame();
  const { t } = useTranslation();
  const isMultiplayer = gameMode === 'multiplayer';
  const playerRole = multiplayerState?.playerRole || null;

  const isAuthorized = (actionName, context = {}) => {
    if (!isMultiplayer) return true;
    return canExecute(playerRole, actionName, context);
  };

  // Translate authority message using t()
  const translateAuthMessage = (actionName) => {
    const enMsg = getAuthorityMessage(actionName);
    if (!enMsg) return '';
    const roles = getRequiredRoles(actionName);
    if (roles.includes('admin')) return t('Only the game host can do this', 'Только хост игры может это сделать');
    if (roles.includes('own_role')) return t('You can only approve your own role', 'Вы можете одобрить только свою роль');
    const namesRu = roles.map(r => ROLE_NAMES_RU[r] || r).join(t(' or ', ' или '));
    return t(enMsg, `Только ${namesRu} может это сделать`);
  };

  /**
   * Returns props to spread on a button.
   * If unauthorized: { disabled: true, title: "Only ... can do this" }
   * If authorized: {}
   */
  const authProps = (actionName, context = {}) => {
    if (!isMultiplayer) return {};
    if (canExecute(playerRole, actionName, context)) return {};
    return {
      disabled: true,
      title: translateAuthMessage(actionName),
    };
  };

  return { isAuthorized, authProps, isMultiplayer, playerRole };
};
