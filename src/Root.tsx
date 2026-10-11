import { Composition, Folder } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { ShapeBurst } from "./ShapeBurst";
import { ComponentsScene } from "./ReactExplainer/ComponentsScene";
import { HookScene } from "./ReactExplainer/HookScene";
import { OutroScene } from "./ReactExplainer/OutroScene";
import { PropsScene } from "./ReactExplainer/PropsScene";
import { ReactExplainer } from "./ReactExplainer/ReactExplainer";
import { StateScene } from "./ReactExplainer/StateScene";
import { VirtualDomScene } from "./ReactExplainer/VirtualDomScene";
import { ComponentsScene as MinimalComponentsScene } from "./ReactExplainerMinimal/ComponentsScene";
import { IntroScene as MinimalIntroScene } from "./ReactExplainerMinimal/IntroScene";
import { OutroScene as MinimalOutroScene } from "./ReactExplainerMinimal/OutroScene";
import { PropsScene as MinimalPropsScene } from "./ReactExplainerMinimal/PropsScene";
import { ReactExplainerMinimal } from "./ReactExplainerMinimal/ReactExplainerMinimal";
import { StateScene as MinimalStateScene } from "./ReactExplainerMinimal/StateScene";
import { VirtualDomScene as MinimalVirtualDomScene } from "./ReactExplainerMinimal/VirtualDomScene";
import { SCENES as MINIMAL_SCENES, TOTAL_FRAMES as MINIMAL_TOTAL_FRAMES } from "./ReactExplainerMinimal/theme";
import { BRAND_DURATION, LogoMark, RepoBanner, SocialPreview } from "./Branding/Branding";
import { Logo } from "./HelloWorld/Logo";
import { Title } from "./HelloWorld/Title";

// Each <Composition> is an entry in the sidebar!

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Elements">
        <Composition
          id="Logo"
          component={Logo}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            logoColor1: "#91EAE4",
            logoColor2: "#86A8E7",
          }}
        />
        <Composition
          id="Title"
          component={Title}
          durationInFrames={115}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            titleText: "Welcome to Remotion",
            titleColor: "#000000",
          }}
        />
      </Folder>
      <Composition
        // You can take the "id" to render a video:
        // bunx remotion render HelloWorld
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        // You can override these props for each render:
        // https://www.remotion.dev/docs/parametrized-rendering
        defaultProps={{
          titleText: "Welcome to Remotion",
          titleColor: "#000000",
        }}
      />
      <Composition
        id="ShapeBurst"
        component={ShapeBurst}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1080}
      />
      <Composition
        id="ReactExplainer"
        component={ReactExplainer}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
      />
      <Folder name="ReactExplainer-Scenes">
        <Composition
          id="ReactExplainer-Hook"
          component={HookScene}
          durationInFrames={105}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainer-Components"
          component={ComponentsScene}
          durationInFrames={195}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainer-Props"
          component={PropsScene}
          durationInFrames={165}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainer-State"
          component={StateScene}
          durationInFrames={165}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainer-VirtualDom"
          component={VirtualDomScene}
          durationInFrames={195}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainer-Outro"
          component={OutroScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
      </Folder>
      <Composition
        id="ReactExplainerMinimal"
        component={ReactExplainerMinimal}
        // Timing lives in ReactExplainerMinimal/theme.ts (SCENES)
        durationInFrames={MINIMAL_TOTAL_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Folder name="ReactExplainerMinimal-Scenes">
        <Composition
          id="ReactExplainerMinimal-Intro"
          component={MinimalIntroScene}
          durationInFrames={MINIMAL_SCENES.intro.duration}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainerMinimal-Components"
          component={MinimalComponentsScene}
          durationInFrames={MINIMAL_SCENES.components.duration}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainerMinimal-Props"
          component={MinimalPropsScene}
          durationInFrames={MINIMAL_SCENES.props.duration}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainerMinimal-State"
          component={MinimalStateScene}
          durationInFrames={MINIMAL_SCENES.state.duration}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainerMinimal-VirtualDom"
          component={MinimalVirtualDomScene}
          durationInFrames={MINIMAL_SCENES.vdom.duration}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
        <Composition
          id="ReactExplainerMinimal-Outro"
          component={MinimalOutroScene}
          durationInFrames={MINIMAL_SCENES.outro.duration}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ background: true }}
        />
      </Folder>
      <Folder name="Branding">
        {/* Render the last frame: npx remotion still RepoBanner media/banner.png --frame=89 */}
        <Composition id="RepoBanner" component={RepoBanner} durationInFrames={BRAND_DURATION} fps={30} width={1280} height={400} />
        <Composition id="SocialPreview" component={SocialPreview} durationInFrames={BRAND_DURATION} fps={30} width={1280} height={640} />
        <Composition id="LogoMark" component={LogoMark} durationInFrames={BRAND_DURATION} fps={30} width={256} height={256} />
      </Folder>
    </>
  );
};
