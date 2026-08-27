import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { i18n } from '../i18n'
import { migrateLegacyLayout } from './migrateLegacyLayout'

export const current = VersionInfo.of({
  version: '2.16.0:1',
  releaseNotes: {
    en_US: `Improved the StartOS integration for Linkwarden 2.16.0.

- Added configurable system and custom SMTP delivery.
- Migrates existing 2.14.1 single-volume installations to the 2.16.0 three-volume layout without losing persisted data.
- Fixed PostgreSQL backup restores by reusing the database created during initialization.
- Aligned repository metadata, documentation, localization, and release automation with Start9 Community conventions.`,
    es_ES: `Mejorada la integración de StartOS para Linkwarden 2.16.0.

- Añadida la configuración de entrega SMTP del sistema y personalizada.
- Migra las instalaciones existentes de 2.14.1 del diseño de un volumen al diseño de tres volúmenes de 2.16.0 sin perder datos persistentes.
- Corregida la restauración de copias de PostgreSQL reutilizando la base de datos creada durante la inicialización.
- Alineados los metadatos, la documentación, la localización y la automatización de lanzamientos con las convenciones de la Comunidad Start9.`,
    de_DE: `Die StartOS-Integration für Linkwarden 2.16.0 wurde verbessert.

- Konfigurierbarer systemweiter und benutzerdefinierter SMTP-Versand wurde hinzugefügt.
- Bestehende 2.14.1-Installationen werden ohne Verlust persistenter Daten vom Ein-Volume-Layout auf das Drei-Volume-Layout von 2.16.0 migriert.
- PostgreSQL-Sicherungswiederherstellungen wurden korrigiert, indem die bei der Initialisierung erstellte Datenbank wiederverwendet wird.
- Repository-Metadaten, Dokumentation, Lokalisierung und Veröffentlichungsautomatisierung wurden an die Konventionen der Start9 Community angepasst.`,
    pl_PL: `Ulepszono integrację StartOS dla Linkwarden 2.16.0.

- Dodano konfigurowalną systemową i niestandardową obsługę SMTP.
- Istniejące instalacje 2.14.1 są migrowane z układu jednego woluminu do układu trzech woluminów 2.16.0 bez utraty trwałych danych.
- Naprawiono przywracanie kopii PostgreSQL przez ponowne użycie bazy utworzonej podczas inicjalizacji.
- Dostosowano metadane repozytorium, dokumentację, lokalizację i automatyzację wydań do konwencji społeczności Start9.`,
    fr_FR: `Amélioration de l'intégration StartOS pour Linkwarden 2.16.0.

- Ajout de la configuration de l'envoi SMTP système et personnalisé.
- Migration des installations 2.14.1 existantes de la disposition à un volume vers la disposition à trois volumes de 2.16.0 sans perte de données persistantes.
- Correction de la restauration des sauvegardes PostgreSQL en réutilisant la base créée pendant l'initialisation.
- Alignement des métadonnées, de la documentation, de la localisation et de l'automatisation des versions sur les conventions de la communauté Start9.`,
  },
  migrations: {
    up: async ({ effects, progress }) => {
      const phase = progress.addPhase(
        i18n('Migrating legacy Linkwarden data'),
        1,
      )
      phase.start()
      await migrateLegacyLayout(effects)
      phase.complete()
    },
    down: IMPOSSIBLE,
  },
})
