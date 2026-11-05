namespace QuantumBlog {
    operation ChangeBasis(q : Qubit) : Unit is Adj + Ctl {
        H(q);
    }

    operation PhaseThroughWork(data : Qubit) : Unit {
        use work = Qubit();
        within {
            CNOT(data, work);
        } apply {
            Z(work);
        }
    }

    operation CheckCompositions() : Result {
        use qs = Qubit[2];
        ChangeBasis(qs[0]);
        Adjoint ChangeBasis(qs[0]);
        Controlled ChangeBasis([qs[0]], qs[1]);
        H(qs[1]);
        PhaseThroughWork(qs[1]);
        H(qs[1]);
        Reset(qs[0]);
        return MResetZ(qs[1]);
    }

    operation Bell() : (Result, Result) {
        use qs = Qubit[2];
        H(qs[0]);
        CNOT(qs[0], qs[1]);
        let first = MResetZ(qs[0]);
        let second = MResetZ(qs[1]);
        return (first, second);
    }
}
