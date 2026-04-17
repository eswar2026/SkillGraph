import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';

function GraphView({ nodes, edges, skillRatingsMap }) {
  const svgRef = useRef();
  const focusReleaseTimerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 1000, height: 700 });
  const [selectedUserPanel, setSelectedUserPanel] = useState(null);
  const [graphSearch, setGraphSearch] = useState('');
  const [searchFocusTick, setSearchFocusTick] = useState(0);

  useEffect(() => {
    return () => {
      if (focusReleaseTimerRef.current) {
        clearTimeout(focusReleaseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!nodes || nodes.length === 0) return;
    
    if (svgRef.current && svgRef.current.parentElement) {
      const width = svgRef.current.parentElement.clientWidth;
      const nodeCount = nodes.length;
      const computedHeight = Math.min(1400, Math.max(700, 520 + nodeCount * 12));
      setDimensions({ width: Math.max(width - 40, 800), height: computedHeight });
    }
    
    const timer = setTimeout(() => {
      drawGraph();
    }, 200);
    
    return () => clearTimeout(timer);
  }, [nodes, edges, skillRatingsMap, graphSearch, searchFocusTick]);

  const drawGraph = () => {
    if (!svgRef.current || !nodes.length) return;
    
    d3.select(svgRef.current).selectAll('*').remove();
    
    const width = dimensions.width;
    const height = dimensions.height;
    
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .style('background', '#fafafa')
      .style('border', '2px solid #ddd')
      .style('border-radius', '8px');
    
    // Separate users and skills
    const users = nodes.filter(n => n.type === 'user');
    const skills = nodes.filter(n => n.type === 'skill');
    
    const userNodes = users.map((user) => {
      return {
        ...user,
        x: width * 0.2 + Math.random() * width * 0.6,
        y: height * 0.2 + Math.random() * height * 0.6,
        // Calculate overall rating from skill-specific ratings
        skills: [],
        skillRatings: {}
      };
    });
    
    // Find which skills belong to which user
    const userSkillsMap = {};
    edges.forEach(edge => {
      if (edge.type === 'HAS_SKILL') {
        if (!userSkillsMap[edge.source]) {
          userSkillsMap[edge.source] = [];
        }
        userSkillsMap[edge.source].push(edge.target);
      }
    });
    
    // Position skills around their owners
    const skillNodes = [];
    const skillPositions = {};
    
    skills.forEach(skill => {
      // Find owner of this skill
      let owner = null;
      for (const [userId, userSkills] of Object.entries(userSkillsMap)) {
        if (userSkills.includes(skill.id)) {
          owner = userNodes.find(u => u.id === userId);
          break;
        }
      }
      
      if (owner) {
        // Position skill near its owner
        const angleToOwner = Math.atan2(owner.y - height/2, owner.x - width/2);
        const skillRadius = Math.min(width, height) * 0.2;
        
        // Calculate position around owner
        const skillCount = userSkillsMap[owner.id]?.length || 1;
        const skillIndex = userSkillsMap[owner.id]?.indexOf(skill.id) || 0;
        const skillAngle = angleToOwner + (skillIndex - skillCount/2) * 0.5;
        
        const x = owner.x + Math.cos(skillAngle) * 80;
        const y = owner.y + Math.sin(skillAngle) * 80;
        
        skillNodes.push({
          ...skill,
          x: x,
          y: y,
          ownerId: owner.id
        });
        
        skillPositions[skill.id] = { x, y };
      } else {
        // Orphan skills (shouldn't happen) go to center
        skillNodes.push({
          ...skill,
          x: width/2,
          y: height/2,
          ownerId: null
        });
      }
    });
    
    // Update user nodes with their skills and ratings
    userNodes.forEach(user => {
      user.skills = userSkillsMap[user.id] || [];
      user.skillRatings = {};
      
      // Get skill-specific ratings
      edges.forEach(edge => {
        if (
          edge.type === 'RATED_SKILL' &&
          edge.toUserId === user.id &&
          edge.target &&
          user.skills.includes(edge.target)
        ) {
          if (!user.skillRatings[edge.target]) {
            user.skillRatings[edge.target] = { total: 0, count: 0, ratings: [] };
          }
          user.skillRatings[edge.target].total += edge.score;
          user.skillRatings[edge.target].count += 1;
          user.skillRatings[edge.target].ratings.push(edge.score);
        }
      });
      
      // Calculate average rating for each skill
      user.skillAverages = {};
      for (const [skill, data] of Object.entries(user.skillRatings)) {
        user.skillAverages[skill] = (data.total / data.count).toFixed(1);
      }
    });
    
    const graphNodes = [...userNodes, ...skillNodes];
    const normalizedSearch = graphSearch.trim().toLowerCase();
    const hasSearch = normalizedSearch.length > 0;
    const matchedNodeIds = new Set(
      graphNodes
        .filter(node => node.name && node.name.toLowerCase().includes(normalizedSearch))
        .map(node => node.id)
    );
    const matchedNodes = graphNodes.filter(node => matchedNodeIds.has(node.id));
    
    const userById = {};
    userNodes.forEach(user => {
      userById[user.id] = user;
    });

    // Prepare edges
    const graphEdges = edges
      .filter(edge => edge.source && edge.target)
      .map(edge => {
        const sourceNode = graphNodes.find(n => n.id === edge.source);
        const targetNode = edge.type === 'RATED_SKILL'
          ? userById[edge.toUserId]
          : graphNodes.find(n => n.id === edge.target);

        return {
          source: sourceNode,
          target: targetNode,
          type: edge.type,
          score: edge.score,
          skillName: edge.skillName,
          comment: edge.comment,
          toUserId: edge.toUserId
        };
      })
      .filter(edge => edge.source && edge.target);

    const userDetailsById = {};
    userNodes.forEach(user => {
      const skillEntries = (user.skills || []).map(skillName => {
        const ratingsForSkill = graphEdges
          .filter(edge => edge.type === 'RATED_SKILL' && edge.toUserId === user.id && edge.skillName === skillName)
          .map(edge => ({
            fromUserId: edge.source.id,
            fromUserName: userById[edge.source.id]?.name || edge.source.name,
            score: edge.score,
            comment: edge.comment || ''
          }));

        const total = ratingsForSkill.reduce((sum, rating) => sum + Number(rating.score || 0), 0);
        const count = ratingsForSkill.length;

        return {
          skillName,
          average: count > 0 ? (total / count).toFixed(1) : null,
          count,
          ratings: ratingsForSkill
        };
      });

      const allRatings = skillEntries.flatMap(entry => entry.ratings);
      const totalRatings = allRatings.length;

      userDetailsById[user.id] = {
        id: user.id,
        name: user.name,
        skills: skillEntries,
        totalRatings
      };
    });
    
    // Draw edges
    const link = svg.append('g')
      .selectAll('line')
      .data(graphEdges)
      .enter()
      .append('line')
      .attr('stroke', d => d.type === 'RATED_SKILL' ? '#ff6b6b' : '#4ecdc4')
      .attr('stroke-width', d => d.type === 'RATED_SKILL' ? 2 : 2)
      .attr('stroke-dasharray', d => d.type === 'RATED_SKILL' ? '6,4' : 'none')
      .attr('opacity', 0.7);
    
    // Draw nodes
    const nodeGroup = svg.append('g')
      .selectAll('g')
      .data(graphNodes)
      .enter()
      .append('g')
      .attr('cursor', 'pointer')
      .call(
        d3.drag()
          .on('start', dragstarted)
          .on('drag', dragged)
          .on('end', dragended)
      );

    svg.on('click', () => {
      setSelectedUserPanel(null);
    });
    
    // User circles
    nodeGroup.filter(d => d.type === 'user')
      .append('circle')
      .attr('r', 40)
      .attr('fill', '#4a90e2')
      .attr('stroke', d => (hasSearch && matchedNodeIds.has(d.id) ? '#ffd166' : '#fff'))
      .attr('stroke-width', d => (hasSearch && matchedNodeIds.has(d.id) ? 5 : 3))
      .attr('opacity', d => (hasSearch && !matchedNodeIds.has(d.id) ? 0.28 : 0.9));

    nodeGroup.filter(d => d.type === 'user')
      .on('click', (event, d) => {
        event.stopPropagation();
        const details = userDetailsById[d.id] || null;
        if (!details) {
          setSelectedUserPanel(null);
          return;
        }

        setSelectedUserPanel({
          details,
          x: d.x,
          y: d.y
        });
      });
    
    // Skill circles
    nodeGroup.filter(d => d.type === 'skill')
      .append('circle')
      .attr('r', 28)
      .attr('fill', '#f5a623')
      .attr('stroke', d => (hasSearch && matchedNodeIds.has(d.id) ? '#ffd166' : '#fff'))
      .attr('stroke-width', d => (hasSearch && matchedNodeIds.has(d.id) ? 5 : 3))
      .attr('opacity', d => (hasSearch && !matchedNodeIds.has(d.id) ? 0.25 : 0.9));
    
    // User names
    nodeGroup.filter(d => d.type === 'user')
      .append('text')
      .text(d => d.name)
      .attr('text-anchor', 'middle')
      .attr('dy', 50)
      .attr('fill', '#333')
      .attr('font-size', '14px')
      .attr('font-weight', 'bold');
    
    // Skill names
    nodeGroup.filter(d => d.type === 'skill')
      .append('text')
      .text(d => d.name.length > 10 ? d.name.substring(0, 8) + '...' : d.name)
      .attr('text-anchor', 'middle')
      .attr('dy', 38)
      .attr('fill', '#333')
      .attr('font-size', '11px')
      .attr('font-weight', 'bold');
    
    // Add rating labels on edges
    const ratingEdges = graphEdges.filter(e => e.type === 'RATED_SKILL' && e.score);
    let edgeLabels = svg.append('g');
    
    if (ratingEdges.length > 0) {
      edgeLabels = svg.append('g')
        .selectAll('text')
        .data(ratingEdges)
        .enter()
        .append('text')
        .text(d => `⭐ ${d.score} (${d.skillName || d.target?.name || 'Skill'})`)
        .attr('font-size', '11px')
        .attr('fill', '#ff6b6b')
        .attr('font-weight', 'bold')
        .attr('stroke', 'white')
        .attr('stroke-width', 0.5)
        .attr('pointer-events', 'none');
      
      edgeLabels
        .attr('x', d => (d.source.x + d.target.x) / 2)
        .attr('y', d => (d.source.y + d.target.y) / 2 - 10);
    }
    
    const simulation = d3.forceSimulation(graphNodes)
      .force('link', d3.forceLink(graphEdges).id(d => d.id).distance(d => d.type === 'RATED_SKILL' ? 180 : 110).strength(0.5))
      .force('charge', d3.forceManyBody().strength(Math.max(-520, -280 - graphNodes.length * 5)))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('x', d3.forceX(width / 2).strength(0.025))
      .force('y', d3.forceY(height / 2).strength(0.025))
      .force('collide', d3.forceCollide().radius(d => d.type === 'user' ? 52 : 38))
      .alpha(1)
      .alphaDecay(0.04)
      .on('tick', () => {
        graphNodes.forEach(d => {
          const margin = d.type === 'user' ? 56 : 40;
          d.x = Math.max(margin, Math.min(width - margin, d.x));
          d.y = Math.max(margin, Math.min(height - margin, d.y));
        });

        link
          .attr('x1', d => d.source.x)
          .attr('y1', d => d.source.y)
          .attr('x2', d => d.target.x)
          .attr('y2', d => d.target.y);

        nodeGroup.attr('transform', d => `translate(${d.x},${d.y})`);

        if (edgeLabels && ratingEdges.length > 0) {
          edgeLabels
            .attr('x', d => (d.source.x + d.target.x) / 2)
            .attr('y', d => (d.source.y + d.target.y) / 2 - 10);
        }
      });

    if (searchFocusTick > 0 && matchedNodes.length > 0) {
      const focusNode = matchedNodes[0];
      focusNode.fx = width / 2;
      focusNode.fy = height / 2;
      simulation.alpha(0.95).restart();

      if (focusReleaseTimerRef.current) {
        clearTimeout(focusReleaseTimerRef.current);
      }

      focusReleaseTimerRef.current = setTimeout(() => {
        focusNode.fx = null;
        focusNode.fy = null;
      }, 1200);
    }

    function dragstarted(event, d) {
      if (!event.active) {
        simulation.alphaTarget(0.3).restart();
      }
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event, d) {
      if (!event.active) {
        simulation.alphaTarget(0);
      }
      d.fx = null;
      d.fy = null;
    }
    
    // Tooltips
    nodeGroup.append('title')
      .text(d => {
        if (d.type === 'user') {
          let skillDetails = '';
          for (const [skill, rating] of Object.entries(d.skillAverages || {})) {
            skillDetails += `\n  - ${skill}: ⭐ ${rating}`;
          }
          return `${d.name}\n📊 Skills:${skillDetails || ' No skills yet'}`;
        } else {
          return `${d.name}\n⭐ Skill Rating: ${d.ownerId ? 'See owner\'s rating' : 'No ratings yet'}`;
        }
      });
  };

  return (
    <div className="graph-container">
      <h3>📈 Knowledge Graph Visualization (Skill-Specific Ratings)</h3>
      <div style={{ marginBottom: '12px', display: 'flex', gap: '8px' }}>
        <input
          type="text"
          placeholder="Search user or skill and press Enter"
          value={graphSearch}
          onChange={(e) => setGraphSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              setSearchFocusTick(prev => prev + 1);
            }
          }}
          style={{ marginBottom: 0 }}
        />
        {graphSearch && (
          <button
            type="button"
            onClick={() => setGraphSearch('')}
            style={{ width: 'auto', padding: '0 14px' }}
          >
            Clear
          </button>
        )}
      </div>
      <div style={{ width: '100%', overflowX: 'auto', overflowY: 'visible' }}>
        <svg ref={svgRef}></svg>
      </div>
      {(!nodes || nodes.length === 0) && (
        <div className="empty-graph">
          <p>✨ No data to display yet!</p>
          <p>Create users, add skills, and rate specific skills!</p>
        </div>
      )}
      {nodes && nodes.length > 0 && (
        <div className="graph-legend">
          <p><strong>📖 Skill-Specific Rating System:</strong></p>
          <p><span style={{color: '#4a90e2', fontSize: '20px'}}>●</span> <strong>Users</strong></p>
          <p><span style={{color: '#f5a623', fontSize: '20px'}}>●</span> <strong>Skills</strong> - Each has its own rating star</p>
          <p><span style={{color: '#4ecdc4'}}>━━━━</span> HAS_SKILL - User owns this skill</p>
          <p><span style={{color: '#ff6b6b'}}>┅┅┅┅</span> RATED_SKILL - Peer rating for specific skill</p>
          <p>💡 <strong>Tip:</strong> Drag nodes to rearrange | Hover for detailed ratings</p>
        </div>
      )}

      {selectedUserPanel && (
        <div
          style={{
            position: 'absolute',
            left: `${Math.max(8, Math.min((selectedUserPanel.x || 0) + 20, dimensions.width - 360))}px`,
            top: `${Math.max(8, Math.min((selectedUserPanel.y || 0) - 40, dimensions.height - 280))}px`,
            width: '340px',
            padding: '14px',
            background: '#f8fbff',
            border: '1px solid #d7e6ff',
            borderRadius: '8px',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.15)',
            zIndex: 30
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h4 style={{ margin: 0, color: '#1f2937' }}>
              User Insights: {selectedUserPanel.details.name}
            </h4>
            <button
              type="button"
              onClick={() => setSelectedUserPanel(null)}
              style={{
                width: '28px',
                height: '28px',
                padding: 0,
                borderRadius: '50%',
                border: '1px solid #cbd5e1',
                background: '#fff',
                color: '#334155',
                cursor: 'pointer'
              }}
            >
              x
            </button>
          </div>

          <p style={{ marginBottom: '8px', color: '#334155', fontSize: '14px' }}>
            Total Skill Ratings: {selectedUserPanel.details.totalRatings}
          </p>

          {selectedUserPanel.details.skills.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '14px' }}>No skills added yet.</p>
          ) : (
            selectedUserPanel.details.skills.map(skill => (
              <div
                key={skill.skillName}
                style={{
                  marginBottom: '10px',
                  padding: '10px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px'
                }}
              >
                <p style={{ margin: 0, fontWeight: 'bold', color: '#0f172a' }}>
                  {skill.skillName} {skill.average ? `- ⭐ ${skill.average} (${skill.count})` : '- No ratings yet'}
                </p>
                {skill.ratings.length > 0 && (
                  <div style={{ marginTop: '6px' }}>
                    {skill.ratings.map((rating, idx) => (
                      <p key={`${skill.skillName}-${rating.fromUserId}-${idx}`} style={{ margin: '3px 0', fontSize: '13px', color: '#334155' }}>
                        {rating.fromUserName} rated ⭐ {rating.score}{rating.comment ? ` - ${rating.comment}` : ''}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default GraphView;