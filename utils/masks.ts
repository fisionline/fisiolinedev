
export const maskCPF = (value: string) => {
    return value
        .replace(/\D/g, '')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})/, '$1-$2')
        .replace(/(-\d{2})\d+?$/, '$1');
};

export const maskRG = (value: string) => {
    return value
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1})/, '$1-$2')
        .replace(/(-\d{1})\d+?$/, '$1'); // RG usually 9 digits
};

export const maskCEP = (value: string) => {
    return value
        .replace(/\D/g, '')
        .replace(/(\d{5})(\d)/, '$1-$2')
        .replace(/(-\d{3})\d+?$/, '$1');
};


export const maskLandline = (value: string) => {
    return value
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{4})(\d)/, '$1-$2')
        .replace(/(-\d{4})\d+?$/, '$1');
};

export const maskMobile = (value: string) => {
    return value
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{5})(\d)/, '$1-$2')
        .replace(/(-\d{4})\d+?$/, '$1');
};

// Generic mask that adapts (keeping for compatibility if needed, but per request we split)
export const maskPhone = (value: string) => {
    const clean = unmask(value);
    if (clean.length > 10) return maskMobile(value);
    return maskLandline(value);
};

export const unmask = (value: string) => {
    return value.replace(/\D/g, '');
};



export const validateMobile = (value: string): boolean => {
    const clean = unmask(value);
    if (clean.length !== 11) return false;

    // Check if 3rd digit is 9 (Mobile standard in Brazil)
    if (clean.substring(2, 3) !== '9') return false;

    // Validate DDD (11-99)
    const ddd = parseInt(clean.substring(0, 2));
    if (ddd < 11 || ddd > 99) return false;

    // Repeated numbers check (simple)
    if (/^(\d)\1+$/.test(clean)) return false;

    return true;
};

export const fetchAddressByCEP = async (cep: string) => {
    const cleanCep = unmask(cep);
    if (cleanCep.length !== 8) return null;

    try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        const data = await response.json();
        if (data.erro) return null;
        return {
            logradouro: data.logradouro,
            bairro: data.bairro,
            cidade: data.localidade,
            estado: data.uf,
            complemento: data.complemento // sometimes empty
        };
    } catch (err) {
        return null;
    }
};
