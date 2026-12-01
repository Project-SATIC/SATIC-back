/**
 * Tipos de domínio do SATIC (porte de src/model/*.java).
 *
 * São objetos de dados simples (serializáveis em JSON) para que o mesmo contrato seja
 * usado pelo servidor Express e pelo front-end. As regras derivadas que no Java eram
 * métodos das entidades (getNumeroAlunos, isLaboratorio, equals) ficam como funções puras.
 */

export type DiaSemana = "SEG" | "TER" | "QUA" | "QUI" | "SEX" | "SAB";
export type Turno = "M" | "T" | "N";
export type StatusAlocacao = "RASCUNHO" | "DEFINITIVA" | "EXTERNA_FIXA";
export type StatusSala = "Disponível" | "Manutenção";

export interface Disciplina {
    codigo: string;
    nome: string;
    cargaHoraria: number;
    /** RN-04: true se requer laboratório. */
    exigeLaboratorio: boolean;
}

/** Janela bloqueada de um docente (RN-02). diaSemana aceita "SEG".."SAB" ou "2".."7". */
export interface IndisponibilidadeDocente {
    id?: number | null;
    professorMatricula: string;
    diaSemana: string;
    turno: string;
    /** Índices das aulas no turno, ex: "56". */
    indiceHorario: string;
}

export interface Professor {
    matriculaSiape: string;
    nome: string;
    indisponibilidades: IndisponibilidadeDocente[];
    /** Janelas marcadas como preferenciais pelo docente. */
    preferencias?: IndisponibilidadeDocente[];
    /** Regime de trabalho (ex.: "DE", "40h", "20h"). */
    regime?: string | null;
    /** Carga máxima semanal de aulas, se definida. */
    cargaMax?: number | null;
}

export interface Sala {
    id?: number | null;
    nome: string;
    capacidade: number;
    /** "Sala", "Laboratório" ou "Auditório". */
    tipoEspaco: string;
    /** "IC", "BL12", "IM", "CTEC" ou "IF". */
    bloco: string;
    alocavelIc: boolean;
    /** "Disponível" (padrão) ou "Manutenção". Sala em manutenção sai do pool do motor e do validador. */
    status?: StatusSala;
    pcs?: number;
    equipamentos?: string[];
    observacao?: string | null;
}

export interface Turma {
    id?: number | null;
    disciplina: Disciplina;
    /** Co-docência N:M. */
    professores: Professor[];
    /** Carga horária de cada docente, indexada pela matrícula SIAPE. */
    cargaHorariaPorDocente: Record<string, number>;
    codigoTurma: string;
    semestre: string;
    /** Ex: "CC", "EC" ou "CC, EC" para turmas conjuntas. */
    cursosOfertados: string;
    /** Período curricular da turma: "1º".."8º" ou "Eletiva". */
    periodo?: string | null;
    /** Notação SIGAA, ex: "35M34" ou "2T56 6T12". */
    horarioSigaa: string;
    vagas: number;
    matriculados: number;
    /** false para turmas ministradas em outros institutos (CTEC/IF). */
    requerAlocacaoIc: boolean;
    /**
     * Aulas de 50 min por semana. Fica no cadastro para a turma continuar sabendo quantas aulas
     * precisa mesmo quando está sem horário (pendente). Ausente: vale o número de aulas do horário.
     */
    aulasSemanais?: number | null;
    /** Permite ao motor de sugestões trocar o formato dos blocos (ex.: 2+2 -> 4 num dia). */
    permitirMudarFormato?: boolean;
}

export interface Alocacao {
    id?: number | null;
    turma: Turma;
    sala: Sala;
    /** Horário efetivamente ocupado; pode diferir de turma.horarioSigaa após um remanejamento confirmado. */
    horarioCodigo: string;
    status: StatusAlocacao;
    dataGeracao?: string | null;
    atualizadoEm?: string | null;
}

/** Demanda efetiva usada no RN-03: matriculados > 0 ? matriculados : vagas. */
export function numeroAlunos(turma: Turma): number {
    return turma.matriculados > 0 ? turma.matriculados : turma.vagas;
}

/** Derivado de tipoEspaco (aceita com ou sem acento, sem diferenciar maiúsculas). */
export function isLaboratorio(sala: Sala): boolean {
    const tipo = sala.tipoEspaco?.toLowerCase();
    return tipo === "laboratório" || tipo === "laboratorio";
}

/** True quando a sala está disponível para uso (status ausente ou "Disponível"). */
export function isSalaDisponivel(sala: Sala | null | undefined): boolean {
    if (!sala) return false;
    return !sala.status || sala.status === "Disponível";
}

/** Igualdade de Turma.equals(): por id quando ambos existem; senão pela chave natural. */
export function mesmaTurma(a: Turma | null | undefined, b: Turma | null | undefined): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    if (a.id != null && b.id != null) return a.id === b.id;
    return a.semestre === b.semestre
        && a.disciplina?.codigo === b.disciplina?.codigo
        && a.codigoTurma === b.codigoTurma;
}

/** Igualdade de Sala.equals(): pelo nome (UNIQUE) quando ambos existem; senão por id. */
export function mesmaSala(a: Sala | null | undefined, b: Sala | null | undefined): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    if (a.nome != null && b.nome != null) return a.nome === b.nome;
    return a.id != null && a.id === b.id;
}

/** Chave legível "CODIGO-TURMA", ex: "COMP373-02". */
export function chaveTurma(turma: Turma): string {
    return `${turma.disciplina.codigo}-${turma.codigoTurma}`;
}

export function identificadorExibicao(turma: Turma): string {
    return `[${turma.disciplina.codigo}] ${turma.disciplina.nome} (T${turma.codigoTurma}) [${turma.cursosOfertados}]`;
}

/**
 * Extrai a lista normalizada de cursos atendidos por uma turma (ex.: "CC, EC" -> ["CC", "EC"]).
 * Independente do prefixo do código da disciplina (COMP*, ECOM*, IART*).
 */
export function cursosDaTurma(turma: Pick<Turma, "cursosOfertados"> | null | undefined): string[] {
    if (!turma?.cursosOfertados) return [];
    return String(turma.cursosOfertados)
        .split(/[,;/]+/)
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);
}

const PERIODO_PPC_POR_DISCIPLINA: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    // 1º Período
    COMP359: { CC: "1º" },
    COMP360: { CC: "1º" },
    COMP361: { CC: "1º" },
    COMP362: { CC: "1º" },
    COMP363: { CC: "1º" },
    CPT0035: { CC: "1º", EC: "1º", IA: "2º" },
    ECOM001: { EC: "1º" },
    FALE0002: { EC: "1º" },
    ECOM002: { EC: "1º" },
    ECOM003: { CC: "1º", EC: "1º" },
    ECOM004: { CC: "1º", EC: "1º" },
    ECOM005: { CC: "2º", EC: "1º" },
    ECOM006: { EC: "1º" },
    IART001: { IA: "1º", CC: "1º" },
    IART002: { IA: "1º", CC: "1º" },
    // 2º Período
    COMP364: { CC: "2º" },
    COMP365: { CC: "2º" },
    COMP366: { CC: "2º" },
    COMP367: { CC: "2º" },
    CPT0036: { CC: "2º", EC: "2º", IA: "3º" },
    ECOM007: { CC: "1º", EC: "2º" },
    ECOM008: { EC: "2º" },
    ECOM009: { EC: "2º" },
    IF0001:  { EC: "2º" },
    ECOM010: { CC: "2º", EC: "2º" },
    ECOM011: { CC: "3º", EC: "2º", IA: "3º" },
    ECOM012: { EC: "2º" },
    ECOM013: { EC: "2º" },
    // 3º Período
    COMP368: { CC: "3º" },
    COMP369: { CC: "3º" },
    COMP370: { CC: "3º" },
    COMP371: { CC: "3º" },
    ECOM014: { EC: "3º" },
    ECOM015: { EC: "3º" },
    ECOM016: { EC: "3º" },
    IF0002:  { EC: "3º" },
    ECOM017: { CC: "Eletiva", EC: "3º", IA: "4º" },
    COMP404: { CC: "Eletiva", EC: "3º", IA: "4º" },
    ECOM018: { EC: "3º" },
    ECOM019: { EC: "3º", CC: "Eletiva" },
    ECOM057: { EC: "3º" },
    // 4º Período
    COMP372: { CC: "4º", IA: "2º" },
    COMP373: { CC: "4º", IA: "4º" },
    COMP374: { CC: "4º" },
    COMP376: { CC: "4º", IA: "5º" },
    COMP377: { CC: "4º" },
    ECOM020: { EC: "4º", CC: "3º" },
    ECOM021: { EC: "4º" },
    ECOM022: { EC: "4º" },
    IF0003:  { EC: "4º" },
    ECOM023: { EC: "4º", CC: "Eletiva" },
    ECOM024: { EC: "4º" },
    ECOM025: { EC: "4º", CC: "2º" },
    ECOM026: { EC: "4º" },
    IF0006:  { EC: "4º" },
    // 5º Período
    COMP378: { CC: "5º" },
    COMP379: { CC: "5º", EC: "Eletiva", IA: "Eletiva" },
    COMP380: { CC: "5º" },
    COMP381: { CC: "5º" },
    COMP383: { CC: "5º" },
    ECOM027: { CC: "4º", EC: "5º" },
    ECOM028: { EC: "5º" },
    ECOM029: { CC: "3º", EC: "5º" },
    ECOM030: { EC: "5º" },
    ECOM031: { CC: "5º", EC: "5º", IA: "4º" },
    ECOM032: { CC: "5º", EC: "5º", IA: "Eletiva" },
    ECOM033: { EC: "5º", CC: "3º" },
    // 6º Período
    COMP382: { CC: "6º" },
    COMP384: { CC: "6º" },
    ECOM034: { EC: "6º" },
    ECOM035: { EC: "6º" },
    ECOM036: { CC: "Eletiva", EC: "6º" },
    ECOM037: { EC: "6º" },
    ECOM040: { EC: "6º" },
    ECOM048: { EC: "6º", CC: "1º" },
    ECOM118: { EC: "6º" },
    ECIV026: { EC: "6º" },
    // 7º Período
    COMP386: { CC: "7º", IA: "9º" },
    COMP387: { CC: "7º", EC: "7º" },
    COMP388: { CC: "7º" },
    ECOM041: { CC: "2º", EC: "7º", IA: "3º" },
    ECOM046: { CC: "7º", EC: "7º" },
    ECOM058: { EC: "7º" },
    ECOM059: { EC: "7º", CC: "Eletiva" },
    ECOM060: { EC: "7º" },
    ECOM063: { EC: "7º" },
    // 8º Período
    COMP385: { CC: "8º" },
    COMP392: { CC: "Eletiva", EC: "8º" },
    ECOM044: { CC: "Eletiva", EC: "8º" },
    ECOM039: { CC: "5º", EC: "8º" },
    ECOM042: { EC: "8º", CC: "Eletiva" },
    ECOM061: { EC: "8º" },
    ECOM062: { EC: "8º" },
    ECOM119: { EC: "8º" },
    ECIV018: { EC: "8º" },
};

/**
 * Formata um mapa de períodos por curso no padrão "1º CC / 3º EC" (ou "Eletiva CC / 3º EC").
 */
export function formatarPeriodoPorCurso(
    cursos: readonly string[],
    mapa: Readonly<Record<string, string>>,
): string {
    const lista = cursos.length > 0 ? cursos : Object.keys(mapa);
    if (lista.length === 0) return "Eletiva";
    return lista
        .map((c) => {
            const per = (mapa[c] ?? "Eletiva").trim() || "Eletiva";
            return `${per} ${c}`;
        })
        .join(" / ");
}

/**
 * Retorna o período curricular padrão formatado por curso (ex.: "Eletiva CC / 3º EC" ou "1º CC")
 * segundo os PPCs oficiais de CC (2019), EC (2014) e IA (2025).
 */
export function periodoCurricularPadrao(
    codigoDisciplina: string | null | undefined,
    cursosOfertados?: string | null,
): string {
    const cod = (codigoDisciplina ?? "").trim().toUpperCase();
    const mapaPpc = PERIODO_PPC_POR_DISCIPLINA[cod] ?? {};
    const cursos = cursosOfertados
        ? cursosDaTurma({ cursosOfertados })
        : Object.keys(mapaPpc);
    if (cursos.length === 0) {
        const fallbackCurso = cod.startsWith("IART") ? "IA" : cod.startsWith("ECOM") || cod.startsWith("ECIV") || cod.startsWith("IF") ? "EC" : "CC";
        return `${mapaPpc[fallbackCurso] ?? "Eletiva"} ${fallbackCurso}`;
    }
    const mapa: Record<string, string> = {};
    for (const c of cursos) {
        mapa[c] = mapaPpc[c] ?? "Eletiva";
    }
    return formatarPeriodoPorCurso(cursos, mapa);
}

/**
 * Extrai o mapa `{ [curso]: periodo }` (ex.: `{ CC: "Eletiva", EC: "3º" }`) de uma turma.
 * Aceita tanto o formato multi-curso `"Eletiva CC / 3º EC"` quanto um período simples `"1º"` ou `"Eletiva"`.
 */
export function periodosPorCursoDaTurma(
    turma: Pick<Turma, "cursosOfertados" | "periodo" | "disciplina"> | null | undefined,
): Record<string, string> {
    if (!turma) return {};
    const cursos = cursosDaTurma(turma);
    const cod = turma.disciplina?.codigo?.trim().toUpperCase() ?? "";
    const mapaPpc = PERIODO_PPC_POR_DISCIPLINA[cod] ?? {};
    const resultado: Record<string, string> = {};
    for (const c of cursos) {
        resultado[c] = mapaPpc[c] ?? "Eletiva";
    }

    const bruto = (turma.periodo ?? "").trim();
    if (!bruto || bruto === "—") return resultado;

    const partes = bruto.split("/").map((p) => p.trim()).filter(Boolean);
    let reconheceuParCurso = false;
    for (const parte of partes) {
        const m = parte.match(/^(.+?)\s+(CC|EC|IA)$/i);
        if (m) {
            const per = m[1].trim();
            const cur = m[2].toUpperCase();
            resultado[cur] = per;
            reconheceuParCurso = true;
        }
    }
    if (!reconheceuParCurso && partes.length === 1) {
        const unico = partes[0];
        if (cursos.length === 1) {
            resultado[cursos[0]] = unico;
        } else {
            for (const c of cursos) {
                if (!(c in mapaPpc)) resultado[c] = unico;
            }
        }
    }
    return resultado;
}
