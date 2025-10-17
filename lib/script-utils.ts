interface StoryboardNode {
    id: string
    title: string
    description: string
    imageUrl: string | null
    imageGenerated: boolean
    generating: boolean
  }
  

  export function extractScenesFromScript(script: string | undefined | null) {
  if (!script || typeof script !== 'string') {
    return []
  }

  const scenes = []
  const sceneRegex = /(?:INT\.|EXT\.)\s+([^\n-]+)\s*-\s*([^\n]+)/gi
  const matches = script.matchAll(sceneRegex)
  
  let sceneNumber = 1
  for (const match of matches) {
    const location = match[1].trim()
    const time = match[2].trim()
    
    scenes.push({
      id: sceneNumber,
      title: `Scene ${sceneNumber}: ${location}`,
      location,
      time,
      description: `${location} - ${time}`,
      order_index: sceneNumber - 1,
    })
    
    sceneNumber++
  }
  
  if (scenes.length === 0) {
    return [{
      id: 1,
      title: 'Scene 1: Opening',
      location: 'Location',
      time: 'Day/Night',
      description: 'No scenes detected yet. Write your script first!',
      order_index: 0,
    }]
  }
  
  return scenes
}

export function parseScriptContent(script: string | undefined | null) {
  if (!script || typeof script !== 'string') {
    return {
      scenes: [],
      wordCount: 0,
      characterCount: 0,
      estimatedDuration: 0,
    }
  }

  const scenes = extractScenesFromScript(script)
  const words = script.trim().split(/\s+/).filter(w => w.length > 0)
  const wordCount = words.length
  const characterCount = script.length
  const estimatedDuration = Math.ceil(wordCount / 150)
  
  return {
    scenes,
    wordCount,
    characterCount,
    estimatedDuration,
  }
}

export function formatSceneNumber(num: number): string {
  return num.toString().padStart(2, '0')
}

export function generateSceneId(projectId: string, sceneNumber: number): string {
  return `${projectId}-scene-${sceneNumber}`
}
