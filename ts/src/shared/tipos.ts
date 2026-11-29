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

const PERIODO_PADRAO_POR_DISCIPLINA: Readonly<Record<string, string>> = {
    COMP359: "1º", COMP360: "1º", COMP361: "1º", COMP362: "1º", CPT0035: "1º",
    ECOM002: "1º", ECOM003: "1º", ECOM005: "1º", ECOM006: "1º", FALE0002: "1º",
    IART001: "1º", IART002: "1º",
    COMP364: "2º", COMP366: "2º", CPT0036: "2º", ECOM007: "2º", ECOM008: "2º",
    ECOM011: "2º", ECOM012: "2º", ECOM013: "2º", ECOM057: "2º", IF0001: "2º",
    COMP369: "3º", COMP370: "3º", COMP372: "3º", ECOM014: "3º", ECOM015: "3º",
    ECOM017: "3º", ECOM018: "3º", ECOM019: "3º", ECOM020: "3º", IF0002: "3º",
    COMP373: "4º", COMP376: "4º", COMP377: "4º", ECOM021: "4º", ECOM023: "4º",
    ECOM024: "4º", ECOM025: "4º", ECOM027: "4º", ECOM033: "4º", IF0003: "4º", IF0006: "4º",
    COMP379: "5º", COMP381: "5º", COMP382: "5º", COMP383: "5º", ECOM028: "5º",
    ECOM029: "5º", ECOM030: "5º", ECOM031: "5º", ECOM032: "5º", ECOM036: "5º",
    ECOM041: "5º", ECIV018: "5º",
    COMP384: "6º", COMP386: "6º", COMP387: "6º", COMP389: "6º", COMP390: "6º",
    ECOM034: "6º", ECOM035: "6º", ECOM037: "6º", ECOM039: "6º", ECOM040: "6º",
    ECOM042: "6º", ECOM066: "6º", ECIV026: "6º",
    COMP385: "7º", COMP388: "7º", COMP392: "7º", COMP395: "7º", COMP399: "7º",
    ECOM048: "7º", ECOM058: "7º", ECOM059: "7º", ECOM060: "7º", ECOM063: "7º",
    ECOM061: "8º", ECOM062: "8º", ECOM087: "8º",
};

/** Retorna o período curricular padrão ("1º".."8º" ou "Eletiva") de uma disciplina do IC/UFAL. */
export function periodoCurricularPadrao(codigoDisciplina: string | null | undefined): string {
    if (!codigoDisciplina) return "Eletiva";
    return PERIODO_PADRAO_POR_DISCIPLINA[codigoDisciplina.trim().toUpperCase()] ?? "Eletiva";
}
