-- Migration: Fix STS 789/2023 typo -> STS 788/2023 in authoritative_sources
-- Correct citation: STS 788/2023, Sala Segunda, de 25 de octubre de 2023, rec. 6084/2021 (ECLI:ES:TS:2023:4596).
-- Note: In authoritative_sources, `title` contains "STS 789/2023" and `content_chunk` contains "Sentencia del Tribunal Supremo 789/2023".

UPDATE public.authoritative_sources
SET
    title = REPLACE(
        REPLACE(title, 'STS 789/2023', 'STS 788/2023'),
        'Sentencia del Tribunal Supremo 789/2023',
        'Sentencia del Tribunal Supremo 788/2023'
    ),
    content_chunk = REPLACE(
        REPLACE(content_chunk, 'STS 789/2023', 'STS 788/2023'),
        'Sentencia del Tribunal Supremo 789/2023',
        'Sentencia del Tribunal Supremo 788/2023'
    )
WHERE
    title LIKE '%STS 789/2023%'
    OR title LIKE '%Sentencia del Tribunal Supremo 789/2023%'
    OR content_chunk LIKE '%STS 789/2023%'
    OR content_chunk LIKE '%Sentencia del Tribunal Supremo 789/2023%';
