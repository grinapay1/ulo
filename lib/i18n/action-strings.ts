/**
 * French translations for server-action and API-route messages, keyed by
 * their English source string. Server code wraps user-visible messages in
 * `loc()` (lib/i18n/server.ts), which returns the French text when the
 * caller's ulo-lang cookie is fr and falls back to the English source.
 * Keeping the English string as the key means unknown/new strings degrade
 * gracefully to English instead of breaking.
 */
export const actionFr: Record<string, string> = {
  "A staff account already uses that email.":
    "Un compte du personnel utilise déjà cet e-mail.",
  "A temporary password needs at least 8 characters.":
    "Un mot de passe temporaire doit contenir au moins 8 caractères.",
  "A task title is required.": "Un titre de tâche est requis.",
  "Account disabled.": "Compte désactivé.",
  "Account updated.": "Compte mis à jour.",
  "Announcement not found.": "Annonce introuvable.",
  "Attachment not found.": "Pièce jointe introuvable.",
  "Channel not found.": "Conversation introuvable.",
  "Check the announcement.": "Vérifiez l'annonce.",
  "Check the decision.": "Vérifiez la décision.",
  "Check the event details.": "Vérifiez les détails de l'événement.",
  "Check the form.": "Vérifiez le formulaire.",
  "Check the key and try again.": "Vérifiez la clé et réessayez.",
  "Check the leave request.": "Vérifiez la demande de congé.",
  "Check the password fields.": "Vérifiez les champs du mot de passe.",
  "Check the room details.": "Vérifiez les détails du salon.",
  "Check the task details.": "Vérifiez les détails de la tâche.",
  "Check your details and try again.":
    "Vérifiez vos informations et réessayez.",
  "Check your message.": "Vérifiez votre message.",
  "Checked in — in the office.": "Arrivée pointée — au bureau.",
  "Checked in — working from home.": "Arrivée pointée — en télétravail.",
  "Checked out. See you next time.": "Départ pointé. À bientôt.",
  "Choose Home or Office.": "Choisissez Domicile ou Bureau.",
  "Choose a conversation first.": "Choisissez d'abord une conversation.",
  "Choose a department.": "Choisissez un département.",
  "Choose a file to attach.": "Choisissez un fichier à joindre.",
  "Choose a valid priority.": "Choisissez une priorité valide.",
  "Choose a valid role.": "Choisissez un rôle valide.",
  "Choose a valid status.": "Choisissez un statut valide.",
  "Comment added.": "Commentaire ajouté.",
  "Confirm the new password.": "Confirmez le nouveau mot de passe.",
  "Confirm your new password.": "Confirmez votre nouveau mot de passe.",
  "Could not add people.": "Impossible d'ajouter ces personnes.",
  "Could not create that room.": "Impossible de créer ce salon.",
  "Could not open that DM.": "Impossible d'ouvrir ce message privé.",
  "Could not save that file.": "Impossible d'enregistrer ce fichier.",
  "Could not update members.": "Impossible de mettre à jour les membres.",
  "Daily is connected. Team calls are on — the Start call button in chat now starts a real call. This setup page is now closed.":
    "Daily est connecté. Les appels d'équipe sont activés — le bouton Démarrer l'appel dans la discussion lance désormais un vrai appel. Cette page de configuration est maintenant fermée.",
  "Email and password are required.": "L'e-mail et le mot de passe sont requis.",
  "Enter a full name.": "Saisissez un nom complet.",
  "Enter a job title.": "Saisissez un intitulé de poste.",
  "Enter a task title.": "Saisissez un titre de tâche.",
  "Enter a valid work email.": "Saisissez un e-mail professionnel valide.",
  "Enter the work email for your account.":
    "Saisissez l'e-mail professionnel de votre compte.",
  "Enter your current password.": "Saisissez votre mot de passe actuel.",
  "Enter your full name.": "Saisissez votre nom complet.",
  "Enter your job title.": "Saisissez votre intitulé de poste.",
  "Enter your password.": "Saisissez votre mot de passe.",
  "Event not found.": "Événement introuvable.",
  "Files must be 10 MB or smaller.": "Les fichiers doivent faire 10 Mo ou moins.",
  "Give the announcement a title.": "Donnez un titre à l'annonce.",
  "Give the event a title.": "Donnez un titre à l'événement.",
  "Give the room a name.": "Donnez un nom au salon.",
  "If that email belongs to a Grina staff account, an admin can reset the password from People. Ask your manager or an admin to help you back in.":
    "Si cet e-mail correspond à un compte du personnel Grina, un administrateur peut réinitialiser le mot de passe depuis Personnel. Demandez à votre manager ou à un administrateur de vous aider à vous reconnecter.",
  "Invalid credentials.": "Identifiants invalides.",
  "Keep announcements under 8000 characters.":
    "Limitez les annonces à 8 000 caractères.",
  "Keep descriptions under 240 characters.":
    "Limitez les descriptions à 240 caractères.",
  "Keep messages under 4000 characters.": "Limitez les messages à 4 000 caractères.",
  "Keep room names under 80 characters.": "Limitez les noms de salon à 80 caractères.",
  "Keep the location under 300 characters.": "Limitez le lieu à 300 caractères.",
  "Keep the note under 1000 characters.": "Limitez la note à 1 000 caractères.",
  "Keep the notes under 2000 characters.": "Limitez les notes à 2 000 caractères.",
  "Keep the reason under 2000 characters.": "Limitez le motif à 2 000 caractères.",
  "Keep the title under 200 characters.": "Limitez le titre à 200 caractères.",
  "Keep titles under 120 characters.": "Limitez les titres à 120 caractères.",
  "Leave request not found.": "Demande de congé introuvable.",
  "Lesson complete. Well done!": "Leçon terminée. Bravo !",
  "Missing the subscription endpoint.": "L'adresse de l'abonnement est manquante.",
  "Name, email, and a password of at least 8 characters are required.":
    "Le nom, l'e-mail et un mot de passe d'au moins 8 caractères sont requis.",
  "Notifications are not switched on for this workspace yet.":
    "Les notifications ne sont pas encore activées pour cet espace de travail.",
  "One or more people could not be added.":
    "Une ou plusieurs personnes n'ont pas pu être ajoutées.",
  "Only HR and management can approve or decline leave requests.":
    "Seuls les RH et la direction peuvent approuver ou refuser les demandes de congé.",
  "Only HR and management can create or change calendar events.":
    "Seuls les RH et la direction peuvent créer ou modifier les événements du calendrier.",
  "Only a pending request can be cancelled.":
    "Seule une demande en attente peut être annulée.",
  "Only staff with permission can add people.":
    "Seul le personnel autorisé peut ajouter des personnes.",
  "Only staff with permission can change account status.":
    "Seul le personnel autorisé peut modifier le statut des comptes.",
  "Only staff with permission can disable accounts.":
    "Seul le personnel autorisé peut désactiver des comptes.",
  "Only staff with permission can edit accounts.":
    "Seul le personnel autorisé peut modifier les comptes.",
  "Only staff with permission can reset passwords.":
    "Seul le personnel autorisé peut réinitialiser les mots de passe.",
  "Only staff with permission can send invites.":
    "Seul le personnel autorisé peut envoyer des invitations.",
  "Only the creator or someone who manages tasks can delete this task.":
    "Seul le créateur ou une personne qui gère les tâches peut supprimer cette tâche.",
  "Only the person who started the call, or an admin or manager, can end it for everyone.":
    "Seule la personne qui a démarré l'appel, ou un administrateur ou manager, peut y mettre fin pour tout le monde.",
  "Password reset.": "Mot de passe réinitialisé.",
  "Pick a date.": "Choisissez une date.",
  "Pick a real date.": "Choisissez une date valide.",
  "Pick a real time.": "Choisissez une heure valide.",
  "Pick a time.": "Choisissez une heure.",
  "Pick at least one person.": "Choisissez au moins une personne.",
  "Pick people to add.": "Choisissez les personnes à ajouter.",
  "Pick someone to message.": "Choisissez une personne à qui écrire.",
  "Please provide the meeting link token and your name (1–60 characters).":
    "Veuillez fournir le jeton du lien de réunion et votre nom (1 à 60 caractères).",
  "Profile updated.": "Profil mis à jour.",
  "Resend invite": "Renvoyer l'invitation",
  "Staff account updated.": "Compte du personnel mis à jour.",
  "Task created.": "Tâche créée.",
  "Task deleted.": "Tâche supprimée.",
  "Task not found.": "Tâche introuvable.",
  "Task updated.": "Tâche mise à jour.",
  "That account is disabled. Enable it before sending an invite.":
    "Ce compte est désactivé. Activez-le avant d'envoyer une invitation.",
  "That does not look like a Daily API key — paste the full key.":
    "Cela ne ressemble pas à une clé API Daily — collez la clé complète.",
  "That file is empty.": "Ce fichier est vide.",
  "That file type is not allowed.": "Ce type de fichier n'est pas autorisé.",
  "That file type is not allowed. Use PDF, an image, a document, a spreadsheet, text/CSV or ZIP.":
    "Ce type de fichier n'est pas autorisé. Utilisez un PDF, une image, un document, un tableur, un texte/CSV ou un ZIP.",
  "That lesson was not found.": "Cette leçon est introuvable.",
  "That person cannot take new work right now.":
    "Cette personne ne peut pas recevoir de nouveau travail pour le moment.",
  "That person is not in your company.":
    "Cette personne ne fait pas partie de votre entreprise.",
  "That person was not found.": "Cette personne est introuvable.",
  "That room was not found.": "Ce salon est introuvable.",
  "That staff account was not found.": "Ce compte du personnel est introuvable.",
  "That subscription endpoint is not a valid URL.":
    "L'adresse de cet abonnement n'est pas une URL valide.",
  "That subscription endpoint must use https.":
    "L'adresse de cet abonnement doit utiliser https.",
  "That subscription is missing its auth secret.":
    "Il manque le secret d'authentification de cet abonnement.",
  "That subscription is missing its p256dh key.":
    "Il manque la clé p256dh de cet abonnement.",
  "That subscription looks wrong.": "Cet abonnement semble incorrect.",
  "That task was not found.": "Cette tâche est introuvable.",
  "The call provider could not admit you to the meeting. Please try again.":
    "Le fournisseur d'appels n'a pas pu vous admettre à la réunion. Veuillez réessayer.",
  "The call provider could not start a meeting. Check the Daily key and try again.":
    "Le fournisseur d'appels n'a pas pu démarrer de réunion. Vérifiez la clé Daily et réessayez.",
  "The end time must be after the start time.":
    "L'heure de fin doit être postérieure à l'heure de début.",
  "The new passwords do not match.": "Les nouveaux mots de passe ne correspondent pas.",
  "The passwords do not match.": "Les mots de passe ne correspondent pas.",
  "The “repeat until” date must be on or after the event date.":
    "La date « répéter jusqu'au » doit être le jour de l'événement ou après.",
  "There is no live call in this conversation.":
    "Il n'y a aucun appel en cours dans cette conversation.",
  "This account is disabled.": "Ce compte est désactivé.",
  "This account is disabled. Ask an admin for help.":
    "Ce compte est désactivé. Demandez l'aide d'un administrateur.",
  "This invite link has expired or was already used. Ask your admin to send you a new invite from People.":
    "Ce lien d'invitation a expiré ou a déjà été utilisé. Demandez à votre administrateur de vous envoyer une nouvelle invitation depuis Personnel.",
  "This invite link is not complete.": "Ce lien d'invitation est incomplet.",
  "This is your test notification. If you can read this, background notifications work on this device.":
    "Ceci est votre notification de test. Si vous pouvez la lire, les notifications en arrière-plan fonctionnent sur cet appareil.",
  "This meeting link is no longer active.": "Ce lien de réunion n'est plus actif.",
  "This request has already been decided.":
    "Cette demande a déjà été traitée.",
  "This setup link has expired or was already used. Ask for a fresh one-time setup link.":
    "Ce lien de configuration a expiré ou a déjà été utilisé. Demandez un nouveau lien de configuration à usage unique.",
  "Those sign-in details do not match a staff account.":
    "Ces identifiants ne correspondent à aucun compte du personnel.",
  "Too many join attempts. Please wait a few minutes and try again.":
    "Trop de tentatives de connexion. Veuillez patienter quelques minutes et réessayer.",
  "Too many sign-in attempts. Try again in {seconds} seconds.":
    "Trop de tentatives de connexion. Réessayez dans {seconds} secondes.",
  "Ulo notifications are on": "Les notifications Ulo sont activées",
  "Use at least 8 characters.": "Utilisez au moins 8 caractères.",
  "User not found.": "Utilisateur introuvable.",
  "Write a comment first.": "Écrivez d'abord un commentaire.",
  "Write a message first.": "Écrivez d'abord un message.",
  "Write the announcement body.": "Écrivez le texte de l'annonce.",
  "You are not in that conversation.":
    "Vous ne participez pas à cette conversation.",
  "You can assign tasks to yourself.": "Vous pouvez vous assigner des tâches.",
  "You can attach files to tasks you own or that are assigned to you.":
    "Vous pouvez joindre des fichiers aux tâches qui vous appartiennent ou qui vous sont assignées.",
  "You can edit tasks you own or that are assigned to you.":
    "Vous pouvez modifier les tâches qui vous appartiennent ou qui vous sont assignées.",
  "You can move tasks you own or that are assigned to you.":
    "Vous pouvez déplacer les tâches qui vous appartiennent ou qui vous sont assignées.",
  "You can only cancel your own leave requests.":
    "Vous ne pouvez annuler que vos propres demandes de congé.",
  "You cannot decide your own leave request — another manager or HR needs to do that.":
    "Vous ne pouvez pas traiter votre propre demande de congé — un autre manager ou les RH doivent le faire.",
  "You cannot delete this task.": "Vous ne pouvez pas supprimer cette tâche.",
  "You cannot edit this task.": "Vous ne pouvez pas modifier cette tâche.",
  "You cannot start a DM with yourself.":
    "Vous ne pouvez pas démarrer un message privé avec vous-même.",
  "You do not have access to that conversation.":
    "Vous n'avez pas accès à cette conversation.",
  "You do not have permission to delete announcements.":
    "Vous n'avez pas l'autorisation de supprimer des annonces.",
  "You do not have permission to edit announcements.":
    "Vous n'avez pas l'autorisation de modifier des annonces.",
  "You do not have permission to pin announcements.":
    "Vous n'avez pas l'autorisation d'épingler des annonces.",
  "You do not have permission to post announcements.":
    "Vous n'avez pas l'autorisation de publier des annonces.",
  "You are not in this room.": "Vous n'êtes pas dans ce salon.",
  "Your To date must be the same day as your From date, or after it.":
    "Votre date de fin doit être le même jour que votre date de début, ou après.",
  "Your account was not found.": "Votre compte est introuvable.",
  "Your current password is incorrect.": "Votre mot de passe actuel est incorrect.",
  "Your password has been updated.": "Votre mot de passe a été mis à jour.",
  "Your password is set. You can now sign in to Ulo.":
    "Votre mot de passe est défini. Vous pouvez maintenant vous connecter à Ulo.",
  "Team calls are not connected yet.":
    "Les appels d'équipe ne sont pas encore connectés.",
  "Team calls are not connected yet. The workspace owner needs to connect the Daily.co account first (see the Ulo README — Calls). No key, no call: nothing is faked here.":
    "Les appels d'équipe ne sont pas encore connectés. Le propriétaire de l'espace de travail doit d'abord connecter le compte Daily.co (voir le README d'Ulo — Appels). Pas de clé, pas d'appel : rien n'est simulé ici.",
};
