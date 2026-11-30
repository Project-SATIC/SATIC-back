-- ============================================================================
-- Migration 007: Período Curricular por Curso na Tabela Turma (Baseado nos PPCs de CC, EC e IA)
-- ============================================================================
-- Permite associar cada turma ao seu período curricular específico em cada curso ofertado
-- (ex.: "1º CC", "Eletiva CC / 3º EC", "2º CC / 1º EC"), refletindo que uma mesma disciplina
-- compartilhada pode ser obrigatória de períodos distintos ou eletiva dependendo do curso.

ALTER TABLE turma
    ADD COLUMN IF NOT EXISTS periodo VARCHAR(60) NOT NULL DEFAULT 'Eletiva';

ALTER TABLE turma
    ALTER COLUMN periodo TYPE VARCHAR(60);

-- Backfill automático das disciplinas da oferta 2026.2 segundo os PPCs oficiais de CC (2019), EC (2014) e IA (2025)
UPDATE turma
SET periodo = CASE id_disciplina
    -- 1º Período CC / EC / IA
    WHEN 'COMP359'  THEN '1º CC'
    WHEN 'COMP360'  THEN '1º CC'
    WHEN 'COMP361'  THEN '1º CC'
    WHEN 'COMP362'  THEN '1º CC'
    WHEN 'CPT0035'  THEN '1º CC / 1º EC'
    WHEN 'ECOM002'  THEN '1º EC'
    WHEN 'ECOM003'  THEN '1º CC / 1º EC'
    WHEN 'ECOM005'  THEN '2º CC / 1º EC'
    WHEN 'ECOM006'  THEN '1º EC'
    WHEN 'FALE0002' THEN '1º EC'
    WHEN 'IART001'  THEN '1º IA'
    WHEN 'IART002'  THEN '1º IA'
    -- 2º Período
    WHEN 'COMP364'  THEN '2º CC'
    WHEN 'COMP366'  THEN '2º CC'
    WHEN 'CPT0036'  THEN '2º CC / 2º EC'
    WHEN 'ECOM007'  THEN '1º CC / 2º EC'
    WHEN 'ECOM008'  THEN '2º EC'
    WHEN 'ECOM011'  THEN '3º CC / 2º EC'
    WHEN 'ECOM012'  THEN '2º EC'
    WHEN 'ECOM013'  THEN '2º EC'
    WHEN 'IF0001'   THEN '2º EC'
    -- 3º Período
    WHEN 'COMP369'  THEN '3º CC'
    WHEN 'COMP370'  THEN '3º CC'
    WHEN 'ECOM014'  THEN '3º EC'
    WHEN 'ECOM015'  THEN '3º EC'
    WHEN 'ECOM017'  THEN 'Eletiva CC / 3º EC'
    WHEN 'ECOM018'  THEN '3º EC'
    WHEN 'ECOM019'  THEN '3º EC'
    WHEN 'ECOM057'  THEN '3º EC'
    WHEN 'IF0002'   THEN '3º EC'
    -- 4º Período
    WHEN 'COMP372'  THEN '4º CC'
    WHEN 'COMP373'  THEN '4º CC'
    WHEN 'COMP376'  THEN '4º CC'
    WHEN 'COMP377'  THEN '4º CC'
    WHEN 'ECOM020'  THEN '4º EC'
    WHEN 'ECOM021'  THEN '4º EC'
    WHEN 'ECOM023'  THEN '4º EC'
    WHEN 'ECOM024'  THEN '4º EC'
    WHEN 'ECOM025'  THEN '4º EC'
    WHEN 'IF0003'   THEN '4º EC'
    WHEN 'IF0006'   THEN '4º EC'
    -- 5º Período
    WHEN 'COMP379'  THEN '5º CC'
    WHEN 'COMP381'  THEN '5º CC'
    WHEN 'COMP383'  THEN '5º CC'
    WHEN 'ECOM027'  THEN '4º CC / 5º EC'
    WHEN 'ECOM028'  THEN '5º EC'
    WHEN 'ECOM029'  THEN '3º CC / 5º EC'
    WHEN 'ECOM030'  THEN '5º EC'
    WHEN 'ECOM031'  THEN '5º CC / 5º EC'
    WHEN 'ECOM032'  THEN '5º CC / 5º EC'
    WHEN 'ECOM033'  THEN '5º EC'
    -- 6º Período
    WHEN 'COMP382'  THEN '6º CC'
    WHEN 'COMP384'  THEN '6º CC'
    WHEN 'ECOM034'  THEN '6º EC'
    WHEN 'ECOM035'  THEN '6º EC'
    WHEN 'ECOM036'  THEN 'Eletiva CC / 6º EC'
    WHEN 'ECOM037'  THEN '6º EC'
    WHEN 'ECOM040'  THEN '6º EC'
    WHEN 'ECOM048'  THEN '6º EC'
    WHEN 'ECIV026'  THEN '6º EC'
    -- 7º Período
    WHEN 'COMP386'  THEN '7º CC'
    WHEN 'COMP387'  THEN '7º CC / 7º EC'
    WHEN 'COMP388'  THEN '7º CC'
    WHEN 'ECOM041'  THEN '2º CC / 7º EC'
    WHEN 'ECOM058'  THEN '7º EC'
    WHEN 'ECOM059'  THEN '7º EC'
    WHEN 'ECOM060'  THEN '7º EC'
    WHEN 'ECOM063'  THEN '7º EC'
    -- 8º Período
    WHEN 'COMP385'  THEN '8º CC'
    WHEN 'COMP392'  THEN 'Eletiva CC / 8º EC'
    WHEN 'ECOM039'  THEN '5º CC / 8º EC'
    WHEN 'ECOM042'  THEN '8º EC'
    WHEN 'ECOM061'  THEN '8º EC'
    WHEN 'ECOM062'  THEN '8º EC'
    WHEN 'ECIV018'  THEN '8º EC'
    -- Eletivas / Ênfases
    WHEN 'COMP441'  THEN 'Eletiva CC / Eletiva EC'
    WHEN 'ECOM095'  THEN 'Eletiva CC / Eletiva EC'
    WHEN 'ECOM179'  THEN 'Eletiva CC / Eletiva EC'
    WHEN 'ECOM066'  THEN 'Eletiva EC'
    WHEN 'ECOM087'  THEN 'Eletiva EC'
    WHEN 'ECOM125'  THEN 'Eletiva EC'
    WHEN 'ECOM189'  THEN 'Eletiva EC'
    ELSE 'Eletiva CC'
END;
