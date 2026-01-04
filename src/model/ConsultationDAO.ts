export interface Consultation {
    id: number;
    doctorId: number;
    patientId: number | null;
    date: string;
    hour: string;
    reason: string;
}

export class ConsultationDAO {
    private static API_URL = "http://192.168.0.101:8080/api/consultations";

    // 1. CHERCHER PAR MEDECIN ou Specialité (Pour la réservation)

    async search(doctorId: number | null, specialtyId: number | null, dateString: string | null): Promise<Consultation[]> {
        try {
            let url = `${ConsultationDAO.API_URL}?`;
            
            // On construit l'URL petit à petit
            if (doctorId && doctorId > 0) url += `doctorId=${doctorId}&`;
            if (specialtyId && specialtyId > 0) url += `specialtyId=${specialtyId}&`;
            
            // Ajout de la date si elle est présente
            if (dateString && dateString !== '') url += `date=${dateString}`;

            const response = await fetch(url);
            if (!response.ok) return [];
            return await response.json();
        } catch (err) {
            console.error(err);
            return [];
        }
    }
    // 2. CHERCHER PAR PATIENT (Pour "Mes Rendez-vous") <-- NOUVEAU
    async getForPatient(patientId: number): Promise<Consultation[]> {
        try {
            // Selon le PDF, l'API accepte ?patientId=...
            const response = await fetch(`${ConsultationDAO.API_URL}?patientId=${patientId}`);
            if (!response.ok) return [];
            return await response.json();
        } catch (err) {
            console.error(err);
            return [];
        }
    }

    // 3. RÉSERVER
    async book(consultationId: number, patientId: number, reason: string): Promise<boolean> {
        const data = { consultationId, patientId, reason };
        try {
            const response = await fetch(ConsultationDAO.API_URL, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return response.ok;
        } catch (err) { return false; }
    }

    // 4. ANNULER
    async cancel(id: number): Promise<boolean> {
        try {
            const response = await fetch(`${ConsultationDAO.API_URL}?id=${id}`, { method: 'DELETE' });
            return response.ok;
        } catch (err) { return false; }
    }
}