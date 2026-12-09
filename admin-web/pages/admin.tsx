import React from 'react';
import { useState, useEffect } from 'react';
import { Button, Table, message } from 'antd';
import { SearchOutlined, PlusOutlined, LoadingOutlined, CheckOutlined } from '@ant-design/icons';
import { useSupabase } from '@/lib/supabase';

const AdminDashboard: React.FC = () => {
  const { supabase } = useSupabase();
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setExercises(data || []);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      setLoading(false);
      message.error('Falha ao carregar exercícios');
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('exercises').delete().eq('id', id);
    if (error) throw error;
    loadExercises();
    message.success('Exercício removido');
  };

  if (loading) {
    return <div>Carregando...</div>;
  }

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: 0 auto }}>
      <h1>Painel Admin - Mobility Free</h1>

      <div style={{ marginBottom: 24 }}>
        <Button
          variant="primary"
          onClick={() => console.log('Abrir modal novo exercício')}
        >
          + Novo Exercício
        </Button>
        <Button
          variant="ghost"
          onClick={() => console.log('Importar WODs')}
        >
          Importar WODs
        </Button>
      </div>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <Table
        dataSource={exercises}
        columns={[
          {
            title: 'Nome',
            dataIndex: 'name',
            key: 'name',
            width: '30%',
          },
          {
            title: 'Zona',
            dataIndex: 'zone',
            key: 'zone',
            width: '15%',
          },
          {
            title: 'Tipo',
            dataIndex: 'type',
            key: 'type',
            width: '15%',
          },
          {
            title: 'Status Revisão',
            dataIndex: 'review_status',
            key: 'review_status',
            width: '15%',
            render: (text: any) => {
              if (text === 'rascunho') {
                return <span style={{ color: 'orange' }}>Rascunho</span>;
              }
              if (text === 'revisado') {
                return <span style={{ color: 'green' }}>Revisado</span>;
              }
              return text;
            },
          },
          {
            title: 'Ações',
            key: 'actions',
            width: '25%',
            render: (_, record: any) => (
              <>
                <Button
                  size="small"
                  onClick={() => console.log('Editar:', record.id)}
                  style={{ marginRight: 8 }}
                >
                  Editar
                </Button>
                <Button
                  size="small"
                  danger
                  onClick={() => handleDelete(record.id)}
                >
                  Excluir
                </Button>
              </>
            ),
          },
        ]}
        bordered
        size="middle"
        rowKey="id"
      />
    </div>
  );
};

export default AdminDashboard;