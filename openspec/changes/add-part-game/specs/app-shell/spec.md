# Spec Delta

## ADDED Requirements

### Requirement: Games available per song
On the song pathway, a game card SHALL be playable when that game is available for the song
and the chosen part (the lyrics game always; "Ma partition" when the part has notes), and
SHALL otherwise stay marked "coming soon" with a short reason when one is known.

#### Scenario: Song without notes
- **WHEN** a song file has lyrics but no notes for her part
- **THEN** "Ma partition" is shown as not available yet, and the lyrics game works as before

#### Scenario: Song with notes
- **WHEN** the song has notes for her part
- **THEN** "Ma partition" opens its hub and shows its mastery on the card
