import React, { useState, useEffect } from 'react';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { AssessmentCreateModal } from './AssessmentCreateModal';
import { AssessmentEditor } from './AssessmentEditor';
import { useTheme } from '../shared/ThemeContext';

export const EvaluationsList: React.FC = () => {
   const { clinicData } = useTheme();
   const [isEditorOpen, setIsEditorOpen] = useState(false);

   // Template Data
   const [templates, setTemplates] = useState<any[]>([]);
   const [loading, setLoading] = useState(false);

   // Creation/Editing State
   const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
   const [editingTemplate, setEditingTemplate] = useState<any | null>(null); // title, color, id?, content?

   const fetchTemplates = React.useCallback(async () => {
      setLoading(true);
      try {
         const { data, error } = await supabase
            .from('ModelosAvaliacao')
            .select('*')
            .order('created_at', { ascending: false });

         if (error) throw error;
         setTemplates(data || []);
      } catch (error) {
         console.error('Error fetching templates:', error);
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => {
      fetchTemplates();
   }, [fetchTemplates]);

   useEffect(() => {
      const channel = supabase.channel('modelos_avaliacao_channel')
         .on('postgres_changes',
            { event: '*', schema: 'public', table: 'ModelosAvaliacao' },
            (payload) => {
               console.log('🔄 [Realtime] ModelosAvaliacao changed:', payload);
               fetchTemplates();
            }
         )
         .subscribe();

      return () => {
         supabase.removeChannel(channel);
      };
   }, [fetchTemplates]);

   const handleDeleteTemplate = async (id: string, e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent opening editor
      if (!confirm('Tem certeza que deseja excluir esta avaliação?')) return;
      try {
         const { error } = await supabase
            .from('ModelosAvaliacao')
            .delete()
            .eq('id', id);

         if (error) throw error;
         fetchTemplates();
      } catch (error) {
         console.error('Error deleting template:', error);
      }
   };

   const handleCreateTemplate = (title: string, color: string) => {
      setEditingTemplate({ title, color });
      setIsCreateModalOpen(false);
      setIsEditorOpen(true);
   };

   const handleEditTemplate = (template: any) => {
      setEditingTemplate(template);
      setIsEditorOpen(true);
   }

   const handleSaveSuccess = () => {
      setIsEditorOpen(false);
      setEditingTemplate(null);
      fetchTemplates();
   };

   // --- RENDER EDITOR ---
   if (isEditorOpen) {
      return (
         <AssessmentEditor
            templateId={editingTemplate?.id}
            initialTitle={editingTemplate?.titulo || editingTemplate?.title}
            initialColor={editingTemplate?.cor || editingTemplate?.color}
            initialContent={editingTemplate?.conteudo}
            onBack={() => setIsEditorOpen(false)}
            onSaveSuccess={handleSaveSuccess}
         />
      );
   }

   // --- RENDER MAIN LIST ---
   return (
      <div className="flex flex-col h-full animate-fadeIn pb-10 overflow-y-auto">

         {/* ... Header ... */}
         <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 shrink-0 gap-4">
            <div>
               <h2 className="text-2xl font-bold text-gray-800">Todas as Avaliações</h2>
               <p className="text-gray-500 text-sm mt-1">Cadastre suas avaliações personalizadas</p>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
               <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="text-white font-medium px-5 py-2.5 rounded-xl shadow-lg transition-all flex items-center gap-2 hover:brightness-110"
                  style={{ backgroundColor: clinicData?.CorPrimaria || '#560bad' }}
               >
                  <Plus size={18} /> <span className="hidden md:inline">Adicionar Avaliação</span>
               </button>
            </div>
         </div>

         {/* TEMPLATES VIEW */}
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {loading ? (
               <p className="text-gray-500 col-span-full text-center py-10">Carregando modelos...</p>
            ) : templates.length === 0 ? (
               <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                  <ClipboardList size={48} className="mb-4 opacity-50" />
                  <p className="text-lg font-medium">Nenhum modelo de avaliação criado.</p>
                  <p className="text-sm">Clique em "Adicionar Avaliação" para começar.</p>
               </div>
            ) : (
               templates.map(template => (
                  <div
                     key={template.id}
                     onClick={() => handleEditTemplate(template)}
                     className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center justify-between group hover:shadow-md transition-all relative overflow-hidden cursor-pointer hover:border-gray-300"
                  >
                     {/* Color Stripe */}
                     <div
                        className="absolute left-0 top-0 bottom-0 w-1.5"
                        style={{ backgroundColor: template.cor || '#ccc' }}
                     />

                     <div className="pl-3">
                        <h3 className="font-bold text-gray-700">{template.titulo}</h3>
                        <p className="text-xs text-gray-400 mt-1">Personalizada</p>
                     </div>

                     <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                           onClick={(e) => handleDeleteTemplate(template.id, e)}
                           className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                           title="Excluir"
                        >
                           <Trash2 size={16} />
                        </button>
                     </div>
                  </div>
               ))
            )}
         </div>

         {/* Create Modal */}
         {isCreateModalOpen && (
            <AssessmentCreateModal
               onClose={() => setIsCreateModalOpen(false)}
               onSave={handleCreateTemplate}
            />
         )}
      </div>
   );
};
