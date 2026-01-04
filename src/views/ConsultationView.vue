<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
// Import des modèles
import { ConsultationDAO, type Consultation } from '../model/ConsultationDAO';
import { ReferenceDAO, type Doctor, type Specialty } from '../model/ReferenceDAO';

// Import des composants enfants 
import MyAppointments from '../components/MyAppointments.vue';
import AvailableConsultations from '../components/AvailableConsultations.vue';

// --- VARIABLES D'ÉTAT (STATE) ---
// Le parent ne garde que les données globales et "ses" données (le patient)
const myConsultations = ref<Consultation[]>([]);
const doctors = ref<Doctor[]>([]);
const specialties = ref<Specialty[]>([]);
const showSearchComponent = ref(false);

// Infos session
const currentPatientId = Number(localStorage.getItem('patientId'));
const currentPatientName = localStorage.getItem('patientName') || 'Patient';

const router = useRouter();
const consultationDAO = new ConsultationDAO();
const referenceDAO = new ReferenceDAO();

// --- INITIALISATION ---
onMounted(async () => {
    if (!currentPatientId) {
        router.push('/');
        return;
    }
    // On charge tout ce qu'il faut pour les enfants
    await loadMyConsultations();
    doctors.value = await referenceDAO.getDoctors();
    specialties.value = await referenceDAO.getSpecialties();
});

async function loadMyConsultations() {
    myConsultations.value = await consultationDAO.getForPatient(currentPatientId);
}

// --- ACTIONS (Gestion des événements des enfants) ---

function handleLogout() {
    localStorage.removeItem('patientId');
    router.push('/');
}

// 1. Suppression (déclenché par MyAppointments)
async function handleCancel(rdvId: number) {
    if (confirm("Voulez-vous vraiment supprimer ce rendez-vous ?")) {
        const success = await consultationDAO.cancel(rdvId);
        if (success) {
            await loadMyConsultations();
            closeSearch(); // On ferme la recherche si elle était ouverte
        }
    }
}

// 2. Ouverture de la recherche (déclenché par MyAppointments)
function openSearch() {
    showSearchComponent.value = true;
}

// 3. Fermeture de la recherche (déclenché par AvailableConsultations)
function closeSearch() {
    showSearchComponent.value = false;
}

// 4. Exécution de la recherche (déclenché par AvailableConsultations)
// L'enfant nous envoie les filtres, le parent fait le fetch, et renvoie les données via le callback
// Dans src/views/ConsultationView.vue

async function onPerformSearch(
    filters: { specId: number, docId: number, date: string }, // Ajout de date ici
    callback: (data: Consultation[]) => void
) {
    
    // Validation : On doit avoir au moins un critère (Médecin OU Spécialité OU Date)
    if (filters.docId === 0 && filters.specId === 0 && filters.date === '') {
        alert("Veuillez choisir au moins une spécialité, un médecin ou une date.");
        return;
    }

    // Appel au DAO avec les 3 critères (on envoie null si vide)
    const results = await consultationDAO.search(
        filters.docId === 0 ? null : filters.docId,
        filters.specId === 0 ? null : filters.specId,
        filters.date === '' ? null : filters.date // On passe la date
    );

    // On ne garde que les créneaux libres
    const freeSlots = results.filter(c => c.patientId === null);
    
    callback(freeSlots);
}

// 5. Réservation (déclenché par AvailableConsultations)
async function handleBook(rdvId: number) {
    const reason = prompt("Motif du rendez-vous ?");
    if (reason) {
        const success = await consultationDAO.book(rdvId, currentPatientId, reason);
        if (success) {
            alert("Rendez-vous confirmé !");
            showSearchComponent.value = false; // On ferme la recherche après succès
            await loadMyConsultations();       // On met à jour la liste principale
        } else {
            alert("Erreur : Créneau probablement déjà pris.");
            // Ici, l'enfant gardera ses anciens résultats, l'utilisateur devra relancer la recherche
        }
    }
}

// --- HELPERS (Fonctions passées en Props aux enfants) ---
function getDoctorName(id: number) {
    const doc = doctors.value.find(d => d.id === id);
    return doc ? `Dr. ${doc.lastName} ${doc.firstName}` : 'Inconnu';
}

function getSpecialtyNameByDoctorId(doctorId: number) {
    const doc = doctors.value.find(d => d.id === doctorId);
    if (!doc) return '-';
    const spec = specialties.value.find(s => s.id === doc.specialtyId);
    return spec ? spec.name : '-';
}
</script>

<template>
  <div class="container">
    
    <header class="page-header">
      <h1>Bonjour {{ currentPatientName }} 👋</h1>
      <button class="btn-logout" @click="handleLogout">Déconnexion</button>
    </header>

    <MyAppointments 
      :appointments="myConsultations" 
      :getDocName="getDoctorName"
      :getSpecName="getSpecialtyNameByDoctorId"
      @delete="handleCancel"
      @showSearch="openSearch" 
    />

    <AvailableConsultations 
      v-if="showSearchComponent"
      :doctors="doctors"
      :specialties="specialties"
      :getDocName="getDoctorName"
      @book="handleBook"
      @cancelSearch="closeSearch"
      @performSearch="onPerformSearch"
    />

  </div>
</template>

<style src="../assets/consultation.css"></style>