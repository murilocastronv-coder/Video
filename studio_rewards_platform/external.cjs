'use strict';

const options=[
 {name:'Prolific',url:'https://www.prolific.com/participants-join-us',info:'https://participant-help.prolific.com/en/articles/445007-who-can-participate-in-studies-on-prolific'},
 {name:'UserTesting',url:'https://www.usertesting.com/get-paid-to-test',info:'https://support.usertesting.com/hc/fr-fr/articles/4405063917075-FAQ-pour-les-candidats'},
 {name:'Clickworker',url:'https://www.clickworker.com/clickworker/',info:'https://support-workplace.clickworker.com/support/solutions/articles/80000671469-is-it-possible-to-work-for-clickworker-from-many-different-countries-all-over-the-world-'},
 {name:'Userfeel',url:'https://www.userfeel.com/fr/tester-faq',info:'https://www.userfeel.com/fr/tester-faq'}
];
const copy={
 pt:{title:'Oportunidades em outros sites',note:'Essas plataformas têm cadastro e pagamento próprios. Não são tarefas do Murilo Rewards e não geram saldo na nossa Carteira. A aprovação, a disponibilidade e os pagamentos dependem de cada plataforma.',cta:'Visitar site oficial',info:'Requisitos oficiais',rows:[
 ['Pesquisas','A França está na lista de países aceitos. Novos participantes podem entrar na fila de espera.'],
 ['Testes de sites e apps','Oferece testes em francês. A candidatura inclui um teste prático.'],
 ['Microtarefas','Cadastros e métodos de pagamento variam por país. Confira a disponibilidade antes de se inscrever.'],
 ['Testes de usabilidade','Você se candidata como testador; a disponibilidade depende do seu perfil e da demanda.']
 ]},
 fr:{title:'Opportunités sur d’autres sites',note:'Ces plateformes gèrent leurs inscriptions et paiements. Ce ne sont pas des missions Murilo Rewards et elles ne créditent pas notre portefeuille. Chaque plateforme fixe l’admission, la disponibilité et les paiements.',cta:'Visiter le site officiel',info:'Conditions officielles',rows:[
 ['Études rémunérées','La France est éligible. Les nouveaux participants peuvent passer par une liste d’attente.'],
 ['Tests de sites et d’apps','Des tests en français sont proposés. La candidature comprend un test pratique.'],
 ['Microtâches','Les inscriptions et modes de paiement varient selon le pays. Vérifiez la disponibilité avant de vous inscrire.'],
 ['Tests d’ergonomie','Postulez comme testeur. Les invitations dépendent du profil et de la demande.']
 ]},
 en:{title:'Opportunities on other sites',note:'These sites handle their own sign-ups and payments. They are not Murilo Rewards tasks and do not credit our wallet. Approval, availability and payment depend on each platform.',cta:'Visit official site',info:'Official requirements',rows:[
 ['Research studies','France is supported. New participants may go on a waitlist.'],
 ['Website and app testing','French tests are supported. Applications include a practice test.'],
 ['Microtasks','Sign-ups and payment methods vary by country. Check availability before applying.'],
 ['Usability testing','Apply as a tester; invitations depend on your profile and demand.']
 ]},
 es:{title:'Oportunidades en otros sitios',note:'Estas plataformas gestionan su propio registro y sus pagos. No son tareas de Murilo Rewards ni generan saldo en nuestra cartera. La aprobación, disponibilidad y el pago dependen de cada sitio.',cta:'Visitar sitio oficial',info:'Requisitos oficiales',rows:[
 ['Estudios remunerados','Francia está admitida. Puede haber lista de espera para nuevos participantes.'],
 ['Pruebas de sitios y apps','Ofrece pruebas en francés. La solicitud incluye una prueba práctica.'],
 ['Microtareas','El registro y los medios de pago varían según el país. Comprueba la disponibilidad antes de inscribirte.'],
 ['Pruebas de usabilidad','Solicita ser tester. Las invitaciones dependen de tu perfil y la demanda.']
 ]},
 de:{title:'Möglichkeiten auf anderen Websites',note:'Anmeldung und Auszahlung laufen über diese Anbieter. Es sind keine Murilo-Rewards-Aufgaben und es gibt keine Gutschrift in unserem Wallet. Zulassung, Verfügbarkeit und Auszahlung hängen vom Anbieter ab.',cta:'Offizielle Website',info:'Offizielle Voraussetzungen',rows:[
 ['Bezahlte Studien','Frankreich wird unterstützt. Es kann eine Warteliste geben.'],
 ['Website- und App-Tests','Tests auf Französisch sind möglich. Zur Bewerbung gehört ein Übungstest.'],
 ['Mikroaufgaben','Anmeldung und Auszahlungen variieren je nach Land. Prüfe die Verfügbarkeit vor der Anmeldung.'],
 ['Usability-Tests','Bewirb dich als Tester. Einladungen richten sich nach Profil und Nachfrage.']
 ]},
 it:{title:'Opportunità su altri siti',note:'Registrazione e pagamenti sono gestiti da queste piattaforme. Non sono attività Murilo Rewards e non accreditano il nostro portafoglio. Ammissione, disponibilità e pagamento dipendono da ciascun sito.',cta:'Visita il sito ufficiale',info:'Requisiti ufficiali',rows:[
 ['Studi retribuiti','La Francia è supportata. I nuovi partecipanti possono entrare in lista d’attesa.'],
 ['Test di siti e app','Sono disponibili test in francese. La candidatura include un test di prova.'],
 ['Microattività','Registrazioni e metodi di pagamento variano secondo il paese. Verifica prima di iscriverti.'],
 ['Test di usabilità','Candidati come tester. Gli inviti dipendono dal profilo e dalla domanda.']
 ]}
};
const escape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function external(locale){
 const t=copy[locale]||copy.pt;
 return '<section class="mr-external" id="oportunidades-externas" aria-labelledby="external-title"><div class="section-title"><h2 id="external-title">'+escape(t.title)+'</h2><p>'+escape(t.note)+'</p></div><div class="mr-external-grid">'+options.map((v,i)=>'<article><p class="mr-external-type">'+escape(t.rows[i][0])+'</p><h3>'+escape(v.name)+'</h3><p>'+escape(t.rows[i][1])+'</p><div class="mr-external-links"><a class="button is-secondary" href="'+escape(v.url)+'" target="_blank" rel="noopener noreferrer">'+escape(t.cta)+'<span class="sr"> '+escape(v.name)+'</span></a>'+(v.info===v.url?'':'<a class="mr-external-info" href="'+escape(v.info)+'" target="_blank" rel="noopener noreferrer">'+escape(t.info)+'<span class="sr"> '+escape(v.name)+'</span></a>')+'</div></article>').join('')+'</div></section>';
}
module.exports={external};
