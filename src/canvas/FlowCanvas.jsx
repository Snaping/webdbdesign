import { useCallback, useEffect } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  applyNodeChanges,
  applyEdgeChanges,
  ConnectionMode,
} from '@xyflow/react';
import TableNode from './TableNode.jsx';
import FkEdge from './FkEdge.jsx';
import { schemaToFlow, fieldIdFromHandle } from './flowMap.js';
import { useSchema, useIssues } from '../hooks/useStore.js';
import { moveTable, removeTable, addRelation, removeRelation } from '../model/schema.js';
import { awareness } from '../model/ydoc.js';

const nodeTypes = { table: TableNode };
const edgeTypes = { fk: FkEdge };

function Flow() {
  const schema = useSchema();
  const issues = useIssues(schema);
  const [nodes, setNodes] = useNodesState([]);
  const [edges, setEdges] = useEdgesState([]);

  // Re-derive nodes/edges from the Yjs-backed schema. While dragging we don't
  // write to Yjs, so the schema (and therefore this effect) stays stable and
  // the drag is smooth; the final position is committed on drag end.
  useEffect(() => {
    const { nodes: n, edges: e } = schemaToFlow(schema, issues);
    setNodes(n);
    setEdges(e);
  }, [schema, issues, setNodes, setEdges]);

  const onNodesChange = useCallback(
    (changes) => {
      setNodes((nds) => applyNodeChanges(changes, nds));
      for (const c of changes) {
        if (c.type === 'position' && c.dragging === false && c.position) {
          moveTable(c.id, Math.round(c.position.x), Math.round(c.position.y));
        }
      }
    },
    [setNodes]
  );

  const onEdgesChange = useCallback(
    (changes) => {
      setEdges((eds) => applyEdgeChanges(changes, eds));
      for (const c of changes) {
        if (c.type === 'remove') removeRelation(c.id);
      }
    },
    [setEdges]
  );

  const onConnect = useCallback((params) => {
    if (!params.source || !params.target) return;
    addRelation({
      sourceTableId: params.source,
      sourceFieldId: fieldIdFromHandle(params.sourceHandle),
      targetTableId: params.target,
      targetFieldId: fieldIdFromHandle(params.targetHandle),
    });
  }, []);

  const onNodesDelete = useCallback((deleted) => {
    for (const n of deleted) removeTable(n.id);
  }, []);

  const onNodeClick = useCallback((_, node) => {
    awareness.setLocalStateField('selectedTable', node.id);
  }, []);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onNodesDelete={onNodesDelete}
      onNodeClick={onNodeClick}
      connectionMode={ConnectionMode.Loose}
      deleteKeyCode={['Delete', 'Backspace']}
      fitView
      minZoom={0.2}
    >
      <Background gap={16} />
      <Controls />
      <MiniMap pannable zoomable />
    </ReactFlow>
  );
}

export default function FlowCanvas() {
  return (
    <ReactFlowProvider>
      <Flow />
    </ReactFlowProvider>
  );
}
