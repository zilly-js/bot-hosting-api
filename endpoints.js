'use strict';

// [HTTP method, path]. ":name" segments become positional arguments.
module.exports = {
  'account.get': ['GET', '/account'],
  'projects.list': ['GET', '/projects'],
  'projects.create': ['POST', '/projects'],
  'projects.delete': ['DELETE', '/projects/:id'], // destructive
  'runtimes.list': ['GET', '/runtimes'],
  'templates.list': ['GET', '/templates'],
  'templates.get': ['GET', '/templates/:slug'],
  'deployments.list': ['GET', '/deployments'],
  'deployments.get': ['GET', '/deployments/:id'],
  'deployments.create': ['POST', '/deployments'],
  'deployments.update': ['PATCH', '/deployments/:id'],
  'deployments.delete': ['DELETE', '/deployments/:id'], // destructive
  'deployments.apply': ['POST', '/deployments/:id/apply'],
  'deployments.check': ['GET', '/deployments/:id/check'],
  'deployments.command': ['POST', '/deployments/:id/command'],
  'deployments.diagnose': ['GET', '/deployments/:id/diagnose'],
  'deployments.power': ['POST', '/deployments/:id/power'],
  'deployments.resize': ['PATCH', '/deployments/:id/resize'],
  'deployments.resources': ['GET', '/deployments/:id/resources'],
  'deployments.move': ['POST', '/deployments/:id/move'],
  'deployments.locations': ['GET', '/deployments/:id/locations'],
  'deployments.relocate': ['POST', '/deployments/:id/relocate'], // destructive
  'deployments.logs': ['GET', '/deployments/:id/logs'],
  'deployments.searchLogs': ['GET', '/deployments/:id/logs/search'],
  'deployments.shell': ['POST', '/deployments/:id/shell'], // destructive
  'deployments.sftp': ['GET', '/deployments/:id/sftp'],
  'deployments.getStartup': ['GET', '/deployments/:id/startup'],
  'deployments.updateStartup': ['PATCH', '/deployments/:id/startup'],
  'deployments.getGit': ['GET', '/deployments/:id/git'],
  'deployments.setAutoPull': ['PATCH', '/deployments/:id/git'],
  'deployments.sync': ['POST', '/deployments/:id/sync'],
  'deployments.enableDomains': ['POST', '/deployments/:id/domains'],
  'deployments.setSlug': ['PATCH', '/deployments/:id/domains/slug'],
  'deployments.removeSlug': ['DELETE', '/deployments/:id/domains/slug'],
  'deployments.setCustomDomain': ['PATCH', '/deployments/:id/domains/custom'],
  'deployments.removeCustomDomain': ['DELETE', '/deployments/:id/domains/custom'],
  'deployments.verifyCustomDomain': ['POST', '/deployments/:id/domains/custom/verify'],
  'deployments.getAi': ['GET', '/deployments/:id/ai'],
  'deployments.enableAi': ['POST', '/deployments/:id/ai'],
  'deployments.updateAi': ['PATCH', '/deployments/:id/ai'],
  'deployments.disableAi': ['DELETE', '/deployments/:id/ai'], // destructive
  'deployments.rotateAiKey': ['POST', '/deployments/:id/ai/key'], // destructive
  'databases.rotatePassword': ['POST', '/deployments/:id/database/password'], // destructive
  'backups.list': ['GET', '/deployments/:id/backups'],
  'backups.get': ['GET', '/deployments/:id/backups/:backupId'],
  'backups.restore': ['POST', '/deployments/:id/backups/:backupId/restore'], // destructive
  'env.list': ['GET', '/deployments/:id/env'],
  'env.set': ['POST', '/deployments/:id/env'],
  'env.update': ['PATCH', '/deployments/:id/env/:key'],
  'env.delete': ['DELETE', '/deployments/:id/env/:key'], // destructive
  'env.audit': ['GET', '/deployments/:id/env/audit'],
  'files.list': ['GET', '/deployments/:id/files'],
  'files.read': ['GET', '/deployments/:id/files/content'],
  'files.write': ['POST', '/deployments/:id/files/content'],
  'files.writeMany': ['POST', '/deployments/:id/files/writeMany'],
  'files.readMany': ['POST', '/deployments/:id/files/read-many'],
  'files.edit': ['POST', '/deployments/:id/files/edit'],
  'files.editMany': ['POST', '/deployments/:id/files/editMany'],
  'files.delete': ['POST', '/deployments/:id/files/delete'], // destructive
  'files.chmod': ['POST', '/deployments/:id/files/chmod'],
  'files.compress': ['POST', '/deployments/:id/files/compress'],
  'files.decompress': ['POST', '/deployments/:id/files/decompress'],
  'files.copy': ['POST', '/deployments/:id/files/copy'],
  'files.mkdir': ['POST', '/deployments/:id/files/folder'],
  'files.move': ['POST', '/deployments/:id/files/move'],
  'files.rename': ['POST', '/deployments/:id/files/rename'],
  'files.history': ['GET', '/deployments/:id/files/history'],
  'files.restore': ['POST', '/deployments/:id/files/restore'], // destructive
  'files.index': ['POST', '/deployments/:id/files/index'],
  'files.outline': ['GET', '/deployments/:id/files/outline'],
  'files.search': ['GET', '/deployments/:id/files/search'],
  'files.tree': ['GET', '/deployments/:id/files/tree'],
  'files.downloadUrl': ['GET', '/deployments/:id/files/download-url'],
  'files.uploadUrl': ['POST', '/deployments/:id/files/upload-url'],
  'packages.list': ['GET', '/deployments/:id/packages'],
  'packages.add': ['POST', '/deployments/:id/packages'],
  'packages.remove': ['POST', '/deployments/:id/packages/remove'],
};
